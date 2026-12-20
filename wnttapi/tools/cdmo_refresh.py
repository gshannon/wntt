#! /usr/bin/env python3
# To run, this must be set in the env:
# DJANGO_SETTINGS_MODULE = project.settings.[dev|prod]

import argparse
import logging
import os
import sys
from datetime import date, datetime, time, timedelta
from pathlib import Path

# In the container, this is run from /wnttapi
sys.path.append(".")

from django import setup
from django.core.exceptions import ObjectDoesNotExist
from django.db.models import Max

from tools.logging_config import force_console_logging

# Django must be set up before importing models or anything that imports them.
setup()
# Immediately reconfigure logging to console.  Now loggers in the following imports will log to console.
force_console_logging()

import app.station as stn
import app.tzutil as tz
from app.datasource import cdmo
from app.datasource.tides import Tide
from app.datasource.winds import Wind
from app.models import Water, get_station
from app.models import Wind as WindDb
from app.timeline import Timeline

# Can't use the normal __main__ logger because this is run as a script, not a module.
logger = logging.getLogger("tools.cdmo_refresh")

args = None
nocontainer = False
tide_diff_found = False
wind_diff_found = False


def main():

    global args, nocontainer
    # This var should be set to 1 in dockerfile, else it should be unset, for running from vscode or command line.
    nocontainer = os.environ.get("IN_CONTAINER", "-") != "1"

    parser = build_parser()
    args = parser.parse_args()
    if args.verbose and args.debug:
        print("Cannot have both verbose and debug")
        parser.print_help()
        return

    if nocontainer:
        station = stn.get_station(args.swmp_station_id, "../datamount/stations")
    else:
        station = stn.get_station(args.swmp_station_id)
    db_station_code = get_station(args.swmp_station_id)

    timeline = get_timeline(station)

    if args.type is None or args.type == "T":
        refresh("T", station, db_station_code, timeline)
    if args.type is None or args.type == "W":
        refresh("W", station, db_station_code, timeline)


def get_timeline(station) -> Timeline:
    if args.start is not None and args.end is not None:
        # We are pulling a specific time range.
        start_dt = datetime.strptime(args.start, "%Y-%m-%dT%H:%M").replace(
            tzinfo=station.time_zone
        )
        end_dt = datetime.strptime(args.end, "%Y-%m-%dT%H:%M").replace(
            tzinfo=station.time_zone
        )
        logger.info(f"Processing {start_dt} to {end_dt} ...")
        timeline = Timeline(start_dt, end_dt)
    elif args.year is not None and args.week is not None:
        timeline = build_week_timeline(int(args.year), int(args.week), station)
    elif args.days_ago_week is not None:
        # go back this number of days, then build timeline of that week
        target = date.today() - timedelta(days=int(args.days_ago_week))
        (year, week, _) = target.isocalendar()
        timeline = build_week_timeline(year, week, station)
    else:
        timeline = None  # We'll just get the latest data

    return timeline


def getDumpPath(type, adhoc: bool = False):
    fname = datetime.now(tz=tz.utc).strftime("%Y%m%d-%H%M%S")
    dirname = "adhoc" if adhoc else date.today().strftime("%Y%m")

    if nocontainer:
        dirpath = f"../data/cdmo/{dirname}"
    else:
        dirpath = f"/data/cdmo/{dirname}"
    filePath = f"{dirpath}/{fname}-{type}.xml"
    # make sure subdirectory exists
    Path(dirpath).mkdir(parents=False, exist_ok=True)
    return filePath


def refresh(
    type: str,
    station: stn.Station,
    db_station_code: str,
    timeline: Timeline,
):
    name = "water" if type == "T" else "wind"

    if timeline is None:
        # Get the latest data, up to 7 days.
        if type == "T":
            last_dt_str = Water.objects.aggregate(Max("time", default=None))[
                "time__max"
            ]
        else:
            last_dt_str = WindDb.objects.aggregate(Max("time", default=None))[
                "time__max"
            ]
        logger.debug(f"Last saved {name} data was for {last_dt_str}")
        timeline = build_latest_timeline(last_dt_str, station)

    logger.info(
        f"Refreshing CDMO {name} data for {station.id}, {timeline.start_dt} - {timeline.end_dt}"
    )

    savePath = None
    if args.xmlsave:
        savePath = getDumpPath(type)
    elif args.xmladhoc:
        savePath = getDumpPath(type, adhoc=True)

    if type == "T":
        tides = cdmo.get_water_data(station, timeline, useDb=False, savePath=savePath)

        if tides is not None and len(tides) > 0:
            if args.debug or args.verbose:
                diffs = diff_water(tides, db_station_code)
                if args.verbose:
                    upsert_water(diffs, db_station_code)
            else:
                upsert_water(tides, db_station_code)
        else:
            logger.info("No matching water records found")

    else:
        winds = cdmo.get_wind_data(
            station,
            timeline,
            useDb=False,
            savePath=savePath,
        )

        if winds is not None and len(winds) > 0:
            if args.debug or args.verbose:
                diffs = diff_wind(winds, db_station_code)
                if args.verbose:
                    upsert_wind(diffs, db_station_code)
            else:
                upsert_wind(winds, db_station_code)
        else:
            logger.info("No matching wind records found")


def diff_water(tides: dict, db_station_code: str) -> dict:
    logger.info(f"Diffing {len(tides)} water records")
    diffs = {}
    for dt, cdmo_rec in tides.items():
        qdt = dt.astimezone(tz.utc).isoformat()
        try:
            db_rec = Water.objects.get(station=db_station_code, time=(qdt))
            if diff_water_record(db_rec, cdmo_rec):
                diffs[dt] = cdmo_rec
        except ObjectDoesNotExist:
            diffs[dt] = cdmo_rec
            logger.info(f"{dt} not in database")

    logger.info(f"Found {len(diffs)} diffs out of {len(tides)} water cdmo records")
    return diffs


def diff_wind(winds: dict, db_station_code: str) -> dict:
    logger.info(f"Diffing {len(winds)} wind records")
    diffs = {}
    for dt, cdmo_rec in winds.items():
        qdt = dt.astimezone(tz.utc).isoformat()
        try:
            db_rec = WindDb.objects.get(station=db_station_code, time=(qdt))
            if diff_wind_record(db_rec, cdmo_rec):
                diffs[dt] = cdmo_rec
        except ObjectDoesNotExist:
            diffs[dt] = cdmo_rec
            logger.info(f"{dt} not in database")

    logger.info(f"Found {len(diffs)} diffs out of {len(winds)} wind cdmo records")
    return diffs


def diff_water_record(db: Water, cdmo: Tide) -> bool:
    """Diff the database record with the CDMO version and return whether or not they are different."""
    global tide_diff_found

    # We only diff water level, as temp is not important in this app
    # TODO: once we no longer need to diff data before 11/5/2026, change to compare clevel_raw instead.
    if cdmo.clevel_nf != db.clevel_nf:
        if not tide_diff_found:
            print("timestamp,raw1,raw2,nf1,nf2")
            tide_diff_found = True
        print(
            f"{db.time},{db.clevel_raw},{cdmo.clevel_raw},{db.clevel_nf},{cdmo.clevel_nf}"
        )
        return True
    return False


def diff_wind_record(db: WindDb, cdmo: Wind) -> bool:
    global wind_diff_found
    if (
        db.gust != cdmo.gust_mph
        or db.speed != cdmo.speed_mph
        or db.dir_deg != cdmo.direction_deg
        or (db.bp is not None and db.bp != cdmo.bp)
    ):
        if not wind_diff_found:
            print("timestamp,speed1,speed2,gust1,gust2,dir1,dir2,bp1,bp2")
            wind_diff_found = True
        print(
            f"{db.time},{db.speed},{cdmo.speed_mph},{db.gust},{cdmo.gust_mph},"
            + f"{db.dir_deg},{cdmo.direction_deg},{db.bp},{cdmo.bp}"
        )
        return True
    return False


def upsert_water(tides: dict, db_station_code: str) -> None:

    if len(tides) == 0:
        logger.info("Nothing to add or update")
        return

    create_cnt = update_cnt = 0
    for dt, tide in tides.items():
        _, created = Water.objects.update_or_create(
            station=db_station_code,
            time=dt.astimezone(tz.utc).isoformat(),
            defaults={
                "temp_f": tide.temp_f,
                "clevel_nf": tide.clevel_nf,
                "clevel_raw": tide.clevel_raw,
            },
        )
        if created:
            create_cnt += 1
        else:
            update_cnt += 1
    logger.info(f"Created {create_cnt}, updated {update_cnt} water records in db")


def upsert_wind(winds: dict, db_station_code: str):

    if len(winds) == 0:
        logger.info("Nothing to add or update")
        return

    create_cnt = update_cnt = 0
    for dt, wind_rec in winds.items():
        _, created = WindDb.objects.update_or_create(
            station=db_station_code,
            time=dt.astimezone(tz.utc).isoformat(),
            defaults={
                "speed": wind_rec.speed_mph,
                "gust": wind_rec.gust_mph,
                "dir_deg": wind_rec.direction_deg,
                "bp": wind_rec.bp,
            },
        )
        if created:
            create_cnt += 1
        else:
            update_cnt += 1
    logger.info(f"Created {create_cnt}, updated {update_cnt} wind records in db")


def build_latest_timeline(last_dt_str, station) -> Timeline:
    last_dt_utc = datetime.fromisoformat(last_dt_str)
    last_dt_local = last_dt_utc.astimezone(station.time_zone)
    now = datetime.now(tz=station.time_zone)
    max_dt_local = min(
        now, last_dt_local + timedelta(days=7)
    )  # don't ask for too much from cdmo
    timeline = Timeline(last_dt_local + timedelta(minutes=15), max_dt_local)
    return timeline


def build_week_timeline(year, week, station):
    start_date = date.fromisocalendar(year, week, 1)
    start_dt = datetime.combine(start_date, time(0), tzinfo=station.time_zone)
    end_dt = start_dt + timedelta(days=7) - timedelta(minutes=15)
    # Optimize. start/end will get 1 hour subtracted for LST, so avoid getting an extra day.
    if tz.is_dst(start_dt):
        start_dt = start_dt + timedelta(hours=1)
    if tz.is_dst(end_dt):
        end_dt = end_dt + timedelta(hours=1)
    logger.info(f"Processing week {week} of {year}: {start_dt} to {end_dt} ...")
    return Timeline(start_dt, end_dt)


def build_parser():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "-s", "--swmp_station_id", help="SWMP station id", required=True
    )
    parser.add_argument(
        "-d",
        "--debug",
        action="store_true",
        help="Debug mode, diff only no upserts",
        required=False,
    )
    parser.add_argument(
        "-v",
        "--verbose",
        action="store_true",
        help="Verbose mode, diff and upserts",
        required=False,
    )
    parser.add_argument(
        "-t",
        "--type",
        required=False,
        choices=["T", "W"],
        help="data type: T=tide & temp, W=wind. Default=both",
    )
    parser.add_argument(
        "-S",
        "--start",
        required=False,
        help="start datetime in America/New_York as YYYY-mm-ddTHH:MM",
    )
    parser.add_argument(
        "-E",
        "--end",
        required=False,
        help="end datetime in America/New_York as YYYY-mm-ddTHH:MM",
    )
    parser.add_argument(
        "-y", "--year", required=False, help="Year to pull, use with --week"
    )
    parser.add_argument(
        "-w", "--week", required=False, help="Week to pull (1-52), use with --year"
    )
    parser.add_argument(
        "-W",
        "--days_ago_week",
        required=False,
        help="Week containing this number of days ago",
    )
    parser.add_argument(
        "-x",
        "--xmlsave",
        required=False,
        action="store_true",
        help="Save all xml files",
    )
    parser.add_argument(
        "-X",
        "--xmladhoc",
        required=False,
        action="store_true",
        help="Save all xml files to adhoc folder",
    )
    return parser


if __name__ == "__main__":
    try:
        main()
    except Exception as e:  # noqa
        logger.error(str(e))
