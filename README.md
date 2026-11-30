# Wells NERR Tide Tracker

This web app displays ocean tide information for Wells, Maine and the nearby coastline. In future it may support other stations which are part of the National Estuarine Research Reserve System (NERRS). Its main value adds over similar apps are:

- Easy access to several past years of observed tide and wind data for the area
- For historical tides, shows predicted vs actual tide values
- Shows future predictions including storm surge in the same graph
- Ability to easily configure an arbitrary location and add its elevation to the graph to compare to tide predictions
- Includes moon phases and other celestial events which influence tides

The main technical features are:

- A React/Typescript front end (wnttapp) with Nginx reverse proxy
- A Python service (wnttapi) in a Django framework, with Gunicorn HTTP/WSGI server
- Sqlite database to track usage and cache data
- Deploys with Docker images, stored at DockerHub
- Hosted on Digital Ocean

### Datums: MLLW vs NAVD88

All elevations displayed in the app are relative to the MLLW (Mean Lower Low Water) datum. The MLLW reference point is not static -- it changes with each National Tidal Datum Epoch (NTDE). By contrast, the NAVD88 datum is permanent and will not change when the NTDE changes. For this reason, we use NAVD88 in the data store and in code logic, only converting to MLLW at display time. This way, when the next NTDE comes into effect, the stored data will remain valid. For the NTDE currently in effect (based on data from 1983-2001), MLLW = NAVD88 + 5.14 feet, as the MLLW reference is 5.14 feet deeper than the NAVD88 reference point.

## Configuration: Build Process

These settings are built into the Docker images which are stored in DockerHub. They do not include secrets such as passwords.

### .version-dev, .version-prod

These files contain the build number. Update them before building for release. E.g. 2.03.

The value must be passed to both docker builds using --build-arg. The front end, wnttapp, passes this value as a param on every API call, and the back end returns a 406 (NotAcceptable) if it does not match its own version. When this happens, wnttapp forces the user to reload the app.

### wnttapp/.env.development, wnttapp/.env.production

Contains wnttapp settings used by React. The Dockerfile should copy these files to the image. All variables must start with "VITE\_" or they will not be visible inside React. Format is KEY=VALUE with no quotes. Do not include secret values like passwords, as they would be visible in the docker image.

### Dockerfile-dev, Dockerfile

For either service, any env variable passed in during the docker image build process using --build-arg can be passed along to the image with the ARG and ENV commands.

## Configuration: Container Creation

### local/.env, remote/config/.env

These files are used to pass secret configuration values such as passwords to the back end, are not part of the git repository. They should be placed on the host in the same directory as the Docker compose file, so they may be read during Docker compose. They should include all secret values and any value that you wish to control at startup without rebuilding the image. Format is KEY=VALUE with no quotes. For example: DJANGO_KEY=xxx, CDMO_PASSWORD=xxx, etc.

## Configuration: Runtime

On the hosting server there is a directory that is mounted by the API Docker container which contains database, csv, and json files which are persistent, and not dependent on Docker container state. See the _volumes_ section in docker-compose.yml for the definition.

- db/
    - wntt.sqlite3 - the database, containing historical tide and wind data, and predicted tides. Tide and Wind data are written with the refresh-cdmo-data cron job. The database is backed up with the db-backup cron job.
- stations/
    - stations.json - configuration details of all supported SWMP stations. See below for details.
    - annual_highs_navd88.json - predicted highs of all supported years for all referenced NOAA stations. Use the astro-highs.py program in local/tools to get the data.
- surge/data/
    - Files in the format [station-id]-[YYYYMMDD-CYCLE].csv. E.g. 8419317-20261130-06.csv. Files are created with the pull-surge-data cron job. There should always be the latest file here for each referenced NOAA station.
- syzygy/
    - perigee.csv : UTC datetimes of moon perigee for the supported date range
    - perihelion.csv : UTC datetimes of earth-sun perihelion for the supported date range
    - phases.csv : UTC datetimes and phase code (NM, FQ, FM, LQ) for moon phases in supported date range
- log_levels.json (optional) - overrides Python logger levels, e.g. `{"app.datasource.cdmo": "DEBUG"}`. Unlike the other runtime config files, this one does not require an API restart -- it's checked on every request and takes effect within one request of being changed. If absent, the hardcoded defaults in the Django settings apply.

## Cron Jobs

On the production server, these jobs run regularly.

### pull-surge-data

This job downloads the latest tide surge prediction file four times per day.

### refresh-cdmo-data

Downloads the latest observed weather and tide readings from CDMO (Centralized Data Management Office) hourly and stores them in the database for use by the app.

### db-backup

Makes a copy of the database daily.

## Maintenance

What date range does the app support? See _get_supported_years_ in util.py. It is the current year, 2 full years in the past, and 1 full year in the future. E.g. in 2026, it's 2024-2027. Partial years are not supported.

There are several events which require action.

1. At the start of very new year
    - Remove data no longer supported from all json, csv files and the database -- astrotide15, astrotidehilo, water & wind.
1. At the end of every year
    - Check annual_highs_navd88.json and make sure that the new year which will soon be available for display is covered.
    - Check the astrotide15 and astrotidehilo tables in the database and make sure the new year is covered.
    - Populate future years of syzygy data as needed.
        - For moon phases: https://aa.usno.navy.mil/calculated/moon/phases?date=2027-01-01&nump=50&format=p&submit=Get+Data
        - For lunar perigee: https://www.fourmilab.ch/earthview/pacalc.html
        - For perihelion: https://www.farmersalmanac.com/aphelion-and-perihelion
1. When a new NTDE (National Tidal Datum Epoch) is released, update all navd88ToMllwConversion values for all stations in stations.json.
1. If a new record high tide occurs at any station, update recordTideNavd88 and recordTideDate in stations.json.

### When a New Station is added

There are no code changes required when a station is added. It is only configuration.

1. Add a configuration section in stations.json and make sure the json is valid and correct.
1. Using their NOAA stationid, use astro-highs.py to get their annual high predictions and add a section to annual_highs_navd88.json.
1. Add them to the station list at the top of the pull-surge-data cron job and run the job from the command line.
1. Restart the API.

---

## stations.json format

    {
        "welinwq": {
            "id": "welinwq",
            "timeZone": "America/New_York",
            "reserveName": "Wells",
            "reserveUrl": "https://www.nerra.org/reserve/wells-reserve/",
            "waterStationName": "Wells Harbor",
            "weatherStationId": "wellfmet",
            "weatherStationName": "Laudholm Farm",
            "noaaStationId": "8419317",
            "noaaStationName": "Wells, ME",
            "noaaStationLocation": {
                "lat": 43.32,
                "lng": -70.563333
            },
            "navd88ToMllwConversion": 5.14,
            "meanHighWaterMllw": 9.13,
            "mapBounds": [
                [43.412, -70.73],
                [43.194, -70.41]
            ],
            "swmpLocation": {
                "lat": 43.320089,
                "lng": -70.563442
            },
            "weatherLocation": {
                "lat": 43.33738,
                "lng": -70.54944
            },
            "recordTideNavd88": 9.25,
            "recordTideDate": "2024-01-13",
            "minDateOverride": null
        },
        [, ... ]
    }
