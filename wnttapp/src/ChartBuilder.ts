import { SyzygyConfig } from './Syzygy'
import { differenceInMinutes, parseISO } from 'date-fns'
import type Station from './Station'
import type { Blob, SyzygyEvent } from './types'
import type { ParseISOOptions } from 'date-fns'

// These constants drive optimal placement settings in the EChart.  Adjust as needed.
const LegendWidthPix = 220 // width of our legend
const GridLeftFactor = 0.08 // this is treated by echarts as a minimum; it's widened when labels don't fit on small screens
const ChartDisplayFactor = 0.833 // this is 10/12 -- the graph is in the middle of a bootstrap row of [col-1 + col-10 + col-1]
const PrevFactor = 0.083 // 1/12 of screen width, size of the Prev/Next columns

export const Dimension = {
    DateTime: 'dt',
    RecordTide: 'rec',
    CustomElevation: 'custom-elevation',
    HighestAnnualPredicted: 'high-annual',
    // These must match the data property name returned from the back end.
    HistTides: 'hist-tides',
    AstroTides: 'astro-tides',
    RecordedStormSurge: 'past-surge',
    WindSpeeds: 'wind-speeds',
    WindGusts: 'wind-gusts',
    ForecastWindSpeeds: 'forecast-wind-speeds',
    PastSurge: 'past-surge',
    ProjectedStormTide: 'future-tide',
    ProjectedStormSurge: 'future-surge',
    HistTidesLabels: 'hist-tides-labels',
    WindDir: 'wind-dir',
    AstroTidesLabels: 'astro-tides-labels',
    ForecastWindDir: 'forecast-wind-dir',
} as const

// For uniquely identifying traces in event handling. Values don't matter, so long as they are unique.
export const LegendId = {
    RecordTide: 1,
    HighestAnnualPredicted: 2,
    CustomElevation: 4,
    ObservedTide: 5,
    PredictedTide: 6,
    RecordedStormSurge: 7,
    ProjectedStormTide: 8,
    ProjectedStormSurge: 9,
    WindGust: 10,
    WindSpeed: 11,
    WindForecast: 12,
    XPastStormTideCheck: 13,
    XPastStormTideCheckBias1: 14,
    XPastStormTideCheckBias2: 15,
    XPastStormSurgeCheck: 16,
    XPastStormSurgeCheckBias1: 17,
    XPastStormSurgeCheckBias2: 18,
} as const

export interface ResponsivePlacement {
    gridLeftPix: number
    gridWidthPix: number
    legendLeftPix: number
    leftColWidthPix: number
}

// Build array of objects to match the length of the blob. Each object must contain the "value" array
// expected by ECharts which will contain the timeline datetime string and either 1 meaning there is a
// syzygy event here, or 0 for no event. If it's a 1, then the object will contain other properties used
// by the app to handle the syzygy event.
export const buildSyzygyData = (
    syzygyData: SyzygyEvent[],
    blob: Blob,
    gridWidth: number,
    inTimeZone: ParseISOOptions,
) => {
    const events = [...syzygyData] // Make a copy we can alter
    // timeline datetimes come over as ISO strings like this: 2027-01-07T00:00:00-05:00
    // We'll use TZDates here so we get accurate DST handling
    const startDate = parseISO(blob[0][0] as string, inTimeZone)
    const endDate = parseISO(blob[blob.length - 1][0] as string, inTimeZone)
    const timelineMinutes = differenceInMinutes(endDate, startDate)

    // Calculate pixels to move symbol from its assigned time to its real location
    const getOffset = (timeline_dt: string, realDt: string) => {
        const actualOffet =
            (Math.abs(differenceInMinutes(parseISO(timeline_dt, inTimeZone), startDate)) /
                timelineMinutes) *
            gridWidth
        const expectedOffset =
            (Math.abs(differenceInMinutes(parseISO(realDt, inTimeZone), startDate)) /
                timelineMinutes) *
            gridWidth
        return expectedOffset - actualOffet
    }

    // Each element in the blob array is a column of data, always starting with datetime.
    // We'll assign the N syzygy events to the first N column[s] of data, then shift their positions
    // with symbolOffset. This frees us from forcing the timelines to contain these event times, a
    // practice that causes problems with the connectNulls flags on series.

    return blob.map((col) => {
        const dt = col[0] as string
        if (events.length > 0) {
            const event = events.shift()!
            return {
                value: [dt, 1],
                symbol: SyzygyConfig[event.code].url,
                symbolSize: 25,
                symbolOffset: [getOffset(dt, event.real_dt), 0],
                code: event.code,
                realDt: event.real_dt,
            }
        }
        return { value: [dt, 0] }
    })
}

export const buildLocalDataSet = (
    blob: Blob,
    station: Station,
    highestAnnualPrediction: number,
    customElevationMllw: number | null,
) => {
    // Build a second dataset for data that's better built here than the backend.
    const localDims = [
        { name: Dimension.DateTime, type: 'time' },
        { name: Dimension.RecordTide, type: 'number' },
        { name: Dimension.HighestAnnualPredicted, type: 'number' },
        ...(customElevationMllw ? [Dimension.CustomElevation] : []),
    ]
    const localBlob = blob.map((rec) => {
        const dt = rec[0] // the 1st element of every column is the datetime string
        const col = [dt, station.recordTideMllw(), highestAnnualPrediction]
        if (customElevationMllw) {
            col.push(customElevationMllw)
        }
        return col
    })

    return { source: localBlob, dimensions: localDims }
}

// Based on current screen width, determine best placement of the grid and legend and grid width so it looks
// great on any screen size.  showingLegend should be false on small screens.
export const getResponsivePlacement = (showingLegend: boolean): ResponsivePlacement => {
    const screenPix = document.body.clientWidth // window.innerWidth counts scrollbar space as usable
    const legendMarginPix = screenPix >= 1000 ? 20 : 10 // We can afford a wider margin on big screens
    const centerColWidthPix = Math.ceil(screenPix * ChartDisplayFactor)
    const gridLeftPix = Math.ceil(centerColWidthPix * GridLeftFactor)
    const leftColWidthPix = Math.ceil(screenPix * PrevFactor)

    const legendLeftPix = centerColWidthPix - LegendWidthPix - legendMarginPix
    const gridWidthPix =
        showingLegend ?
            centerColWidthPix - gridLeftPix - LegendWidthPix - legendMarginPix * 2
        :   centerColWidthPix - gridLeftPix * 2

    return { gridLeftPix, gridWidthPix, legendLeftPix, leftColWidthPix }
}

export const buildGridLayout = (
    showingWind: boolean,
    placement: ResponsivePlacement,
    bgColor: string,
) => {
    const syzygyTop = '17%'
    const syzygyHeight = '3%'
    const tideGridTop = '20%'
    const windGridTop = '54%'
    const windGridHeight = '25%'

    const tideGridHeight = showingWind ? '30%' : '57%'
    const grid = [
        // The top section of the grid is only for the moon/sun symbols
        {
            left: placement.gridLeftPix,
            top: syzygyTop,
            width: placement.gridWidthPix,
            height: syzygyHeight,
        },
        {
            show: true,
            backgroundColor: bgColor,
            left: placement.gridLeftPix,
            top: tideGridTop,
            width: placement.gridWidthPix,
            height: tideGridHeight,
        },
        ...(showingWind ?
            [
                {
                    show: true,
                    backgroundColor: bgColor,
                    left: placement.gridLeftPix,
                    top: windGridTop,
                    width: placement.gridWidthPix,
                    height: windGridHeight,
                },
            ]
        :   []),
    ]
    return grid
}
