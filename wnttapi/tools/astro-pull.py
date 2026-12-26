#! /usr/bin/env python3
# You must have this in the env.
# DJANGO_SETTINGS_MODULE = project.settings.[dev|prod]
import argparse
import csv
import logging
import os
import sys
from datetime import date

# Allow this to be run from anywhere
base = os.environ.get("WNTT")
sys.path.append(f"{base}/wnttapi")

# Django must be set up before importing models.
from django import setup  # pyright: ignore[reportMissingModuleSource]
from django.core.exceptions import (  # pyright: ignore[reportMissingModuleSource]
    ObjectDoesNotExist,
)

setup()

import app.tzutil as tz  # pyright: ignore[reportMissingImports]
from app.datasource import astrotide as astro  # pyright: ignore[reportMissingImports]
from app.models import (  # pyright: ignore[reportMissingImports]
    AstroTide15,
    AstroTideHilo,
)
from app.station import (  # pyright: ignore[reportMissingImports]
    get_station_with_noaa_id,
)
from app.timeline import Timeline  # pyright: ignore[reportMissingImports]

logger = logging.getLogger(__name__)
Wells_noaa_id = "8419317"


def main():
    parser = argparse.ArgumentParser(
        description="Pull predicted tides from NOAA tides&currents service and upserts them in the database"
    )
    parser.add_argument("command", choices=["csv", "diff", "upsert"], help="command")
    parser.add_argument("-n", "--noaa-id", help="NOAA station id, defaults to 8419317")
    parser.add_argument("-s", "--start", help="start date, YYYY-MM-DD", required=True)
    parser.add_argument("-e", "--end", help="end date, YYYY-MM-DD", required=True)
    parser.add_argument(
        "-t",
        "--type",
        choices=["15", "HL"],
        help="data type: 15=15-min, HL=Hi/low. Default=both",
    )

    args = parser.parse_args()
    noaa_id = args.noaa_id if args.noaa_id else Wells_noaa_id

    swmp_station = get_station_with_noaa_id(
        noaa_id, data_dir=f"{base}/datamount/stations"
    )

    # We are pulling a specific date range, not just getting latest data.
    start_dt = tz.datetime_first(
        date.strptime(args.start, "%Y-%m-%d"), swmp_station.time_zone
    )
    end_dt = tz.datetime_last(
        date.strptime(args.end, "%Y-%m-%d"), swmp_station.time_zone
    )
    print(f"Processing {start_dt} to {end_dt} ...", file=sys.stderr)
    timeline = Timeline(start_dt, end_dt)

    if args.type == "15":
        data_with_local = astro.get_15m_astro_tides(
            noaa_id, timeline, unity, useDb=False
        )
    else:
        data_with_local = astro.get_hilo_astro_tides(
            noaa_id, timeline, unity, useDb=False
        )
    # All dts come back from astro module in station timezone. We need it UTC + isoformat here.
    data = {
        dt.astimezone(tz.utc).isoformat(): nav_level
        for dt, nav_level in data_with_local.items()
    }

    # CSV is handy for importing to a database.
    if args.command == "csv":
        output = csv.writer(sys.stdout)
        if args.type == "15":
            output.writerow(["noaa_id", "dt", "nav_level"])  # Write header row
            for utc_dt, level in data.items():
                output.writerow([noaa_id, utc_dt, level])
        else:
            output.writerow(
                ["noaa_id", "dt", "real_dt", "nav_level", "hilo"]
            )  # Write header row
            for utc_dt, pred in data.items():
                output.writerow(
                    [
                        noaa_id,
                        utc_dt,
                        pred.real_dt.astimezone(tz.utc).isoformat(),
                        pred.value,
                        pred.hilo.value,
                    ]
                )

    elif args.command == "upsert":
        if args.type == "15":
            for dt, level in data.items():
                AstroTide15.objects.update_or_create(
                    noaa_id=noaa_id, time=dt, nav_level=level
                )
            print(f"Upserted {len(data)} records")

        else:
            for dt, pred_hilo in data.items():
                utc_real_dt = pred_hilo.real_dt.astimezone(tz.utc).isoformat()
                AstroTideHilo.objects.update_or_create(
                    noaa_id=noaa_id,
                    time=dt,
                    real_time=utc_real_dt,
                    hilo=pred_hilo.hilo.value,
                    nav_level=pred_hilo.value,
                )
            print(f"Upserted {len(data)} records")

    elif args.command == "diff":
        diff_cnt = 0
        if args.type == "15":
            for dt, level in data.items():
                diff_cnt += diff_15(noaa_id, dt, level)
            print(f"Found {diff_cnt} diffs out of {len(data)} records")

        else:
            for dt, pred_hilo in data.items():
                diff_cnt += diff_hilo(dt, noaa_id, pred_hilo)
            print(f"Found {diff_cnt} diffs out of {len(data)} records")

    else:
        raise Exception(f"bad command: {args.command}")  # noqa


def diff_15(noaa_id, utc_dt, nav_level) -> int:
    try:
        db_rec = AstroTide15.objects.get(noaa_id=noaa_id, time=utc_dt)
        if db_rec.nav_level == nav_level:
            return 0
        print(f"{db_rec.id}: {utc_dt} old={db_rec.nav_level} new={nav_level}")
    except ObjectDoesNotExist:
        logger.info(f"{utc_dt} not in database")
        return 1


def diff_hilo(dt, noaa_id, pred_hilo) -> int:
    utc_real_dt = pred_hilo.real_dt.astimezone(tz.utc).isoformat()
    try:
        db_rec = AstroTideHilo.objects.get(noaa_id=noaa_id, time=dt)
        if (
            db_rec.real_time == utc_real_dt
            and db_rec.hilo == pred_hilo.hilo.value
            and db_rec.nav_level == pred_hilo.value
        ):
            return 0
        else:
            print(
                f"{db_rec.id}: {dt} "
                + f"old=[{db_rec.real_time}/{db_rec.hilo}/{db_rec.nav_level}] "
                + f"new=[{utc_real_dt}/{pred_hilo.hilo.value}/{pred_hilo.level}"
            )
            return 1
    except ObjectDoesNotExist:
        logger.info(f"{utc_real_dt} not in database")
        return 1


def unity(navd88_level):
    return navd88_level


if __name__ == "__main__":
    try:
        main()
    except Exception as e:  # noqa
        print(str(e))
