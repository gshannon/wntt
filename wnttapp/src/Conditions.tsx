import './css/Conditions.css'
import { Spinner } from 'react-bootstrap'
import { Link } from './Links'
import { degreesToDir, roundTo } from './utils'
import { format } from 'date-fns'
import { SyzygyConfig } from './Syzygy'
import { AppContext } from './AppContext'
import { useContext } from 'react'
import ErrorBlock from './ErrorBlock'
import type { LatestConditions } from './types'

export default function Conditions({
    data,
    error,
}: {
    data: LatestConditions | null
    error: unknown
}) {
    const ctx = useContext(AppContext)
    // Graph/Map/EChart/GetDates/Conditions only mount once a station is set (see Control.tsx / Home guards).
    const station = ctx.station!
    const noData = '--'

    // Convert iso date string into 'Aug 5 10:05 PM' format. Don't need year here.
    const format_dt = (dts: string | number | Date) => {
        return format(dts, 'MMM d h:mm a')
    }

    // Same as format_dt but only time portion
    const format_tm = (dts: string) => {
        const dt = new Date(dts)
        const re = /:\d\d /
        const tm = dt.toLocaleTimeString('en-US').replace(re, ' ')
        return tm
    }

    if (error) {
        return (
            <>
                <ErrorBlock error={error} />
            </>
        )
    }

    if (!data) {
        return (
            <div className='text-center'>
                <Spinner animation='border' variant='primary' />
            </div>
        )
    }

    const now = format_dt(new Date())
    const inches = data.next_tide_surge != null ? data.next_tide_surge * 12 : null
    const wind_dir_str = degreesToDir(data.wind_dir_deg ?? 0)

    return (
        <div className='cond-container'>
            <div className='cond-col-header'>Metric</div>
            <div className='cond-col-header'>Value</div>
            <div className='cond-col-header'>As of</div>
            <div className='horizontal-line'></div>

            {/* current tide */}
            <div className='cond-label'>Water Level</div>
            <div className='cond-data'>
                {data.tide_dir ? `${data.tide} ft MLLW ${data.tide_dir}` : noData}
            </div>
            {/* this is observation time */}
            <div className='cond-time'>{data.tide_time ? format_dt(data.tide_time) : noData}</div>

            {/* next high tide level */}
            <div className='cond-label'>
                Next High Tide<sup>*</sup>
            </div>
            <div className='cond-data'>
                {data.next_high_tide ?
                    `${data.next_tide_dt ? `${format_tm(data.next_tide_dt)}` : noData} ${data.next_high_tide} ft `
                :   noData}
            </div>
            <div className='cond-time'>{now}</div>

            {/* storm surge */}
            <div className='cond-label'>
                Storm Surge<sup>*</sup>
            </div>
            <div className='cond-data'>
                {data.next_tide_surge == null ?
                    noData
                :   `${data.next_tide_surge} ft (${roundTo(inches ?? 0, 1)} in)`}
            </div>
            <div className='cond-time'>{data.surge_time ? format_dt(data.surge_time) : noData}</div>

            {/* wind speed */}

            <div className='cond-label'>Wind Speed</div>
            <div className='cond-data'>
                {data.wind_speed == null ? noData : `${data.wind_speed} mph from ${wind_dir_str}`}
            </div>
            <div className='cond-time'>{data.wind_time ? format_dt(data.wind_time) : noData}</div>

            {/* wind gust */}
            <div className='cond-label'>Wind Gust</div>
            <div className='cond-data'>
                {data.wind_gust == null ? noData : `${data.wind_gust} mph`}
            </div>
            <div className='cond-time'>{data.wind_time ? format_dt(data.wind_time) : noData}</div>

            {/* water temp */}
            <div className='cond-label'>Water Temp</div>
            <div className='cond-data'>{data.temp ? `${data.temp}º F` : noData}</div>
            <div className='cond-time'>{data.tide_time ? format_dt(data.tide_time) : noData}</div>

            {/* current moon phase */}
            <div className='cond-label'>Moon Phase</div>
            <div className='cond-data'>
                {data.phase ? `${SyzygyConfig[data.phase].name}` : noData}
            </div>
            <div className='cond-time'>{data.phase_dt ? format_dt(data.phase_dt) : noData}</div>

            {/* next moon phase */}
            <div className='cond-label'>Next Phase</div>
            <div className='cond-data'>
                {data.next_phase ? `${SyzygyConfig[data.next_phase].name}` : noData}
            </div>
            <div className='cond-time'>
                {data.next_phase_dt ? format_dt(data.next_phase_dt) : noData}
            </div>
            <div className='horizontal-line'></div>
            <div className='footnotes'>
                <sup>*</sup>Next High Tide does not include Storm Surge.
            </div>
            <div className='footnotes'>
                Source of this data:&nbsp; &nbsp;
                <Link
                    href={`https://cdmo.baruch.sc.edu/pwa/index.html?stationCode=${station.id}`}
                    text='Water'
                />
                &nbsp; &nbsp;
                <Link
                    href={`https://cdmo.baruch.sc.edu/pwa/index.html?stationCode=${station.weatherStationId}`}
                    text='Weather'
                />
            </div>
        </div>
    )
}
