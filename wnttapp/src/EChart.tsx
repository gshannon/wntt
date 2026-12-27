import type { GraphData } from './types'
import { useContext, useState, useRef } from 'react'
import { AppContext } from './AppContext'
import { degreesToDir, isSmallScreen, toDate, toEchartDegrees } from './utils'
import * as storage from './storage'
import ReactECharts from 'echarts-for-react'
import { format, parseISO } from 'date-fns'
import { tz, TZDate } from '@date-fns/tz'
import Spinner from 'react-bootstrap/Spinner'
import {
    Dimension,
    LegendId,
    buildLocalDataSet,
    buildSyzygyData,
    getResponsivePlacement,
    buildGridLayout,
} from './ChartBuilder'
import SyzygyPopup from './SyzygyPopup'
import { isSyzygyCode, SyzygyCode, SyzygyConfig } from './Syzygy'
import ErrorBlock from './ErrorBlock'
import BlueArrow from './images/util/arrow-blue.png?inline'
import GreenArrow from './images/util/arrow-green.png?inline'
import BlackArrow from './images/util/arrow-black.png?inline'

const CustomElevationColor = '#17becf'
const RecordTideColor = '#d62728'
const HighestAnnualPredictedColor = '#ff7f0e'
const ProjectedStormTideColor = '#9467bd'
const ObservedTideColor = '#2ca02c'
const PredictedTideColor = '#0b7dcc'
const RecordedStormSurgeColor = '#bcbd22'
const ProjectedStormSurgeColor = '#e377c2'
const WindGustColor = '#0b7dcc'
const WindSpeedColor = '#17becf'
const PlotBgColor = '#f3f2f2'
const GridBgColor = '#ededf3'
const ForecastWindSpeedColor = '#8D89A6'
const gridLineDarkColor = '#3c3941'
const gridLineLightColor = '#ccc'

const PredictedTideTitle = 'Predicted Tide'
const RecordedStormSurgeTitle = 'Recorded Storm Surge'
const ObservedTideTitle = 'Observed Tide'
const ProjectedStormTideTitle = 'Projected Storm Tide'
const ProjectedStormSurgeTitle = 'Projected Storm Surge'
const WindSpeedTitle = 'Wind Speed'
const WindGustTitle = 'Wind Gust'
const ForecastWindSpeedTitle = 'Forecast Wind Speed'
const xAxisFormat = '{hh}:{mm} {A}\n{MMM} {d}'

/*
 * "data" param is an object that contains everything we need to display the graph.  Properties:
 *   blob : data for all non-constant plots, array of arrays.  Each outer array element contains
 *      an array corresponding to a "column" in the graph. The nominal case would be for a
 *      single day, where there would normally be 97 elements, with [0] being the datetime in ISO
 *      format '2026-12-28T00:00:00-05:00', and subsequent values being one element for each
 *      dimension in data.dimensions. Missing data is represented by null, with the result that
 *      every inner array is of identical length.
 *   dimensions : array of dimension names/keys used to identify discrete data herein. See the
 *      Dimensions object for defintions.
 *   syzygy : list of objects for sun/moon symbols, may be empty. Each element has:
 *      {'code': <code>, 'real_dt': <ISO datetime>}
 *   subtitle : date range subtitle for graph
 *   highest_annual_prediction : highest predicted astro tide for the year in mllw
 */

export default function Chart({
    error,
    loading,
    hiloMode,
    data,
}: {
    error: unknown
    loading: boolean
    hiloMode: boolean
    data: GraphData
}) {
    const ctx = useContext(AppContext)
    // Graph/Map/EChart/GetDates/Conditions only mount once a station is set (see Control.tsx / Home guards).
    const station = ctx.station!
    const inTimeZone = { in: tz(station.timeZone) } // Use for creating TZDate's as needed
    const customElevationNav = ctx.customElevationNav
    const showElevation =
        customElevationNav && customElevationNav <= station.maxCustomElevationNavd88()
    const customElevationMllw = showElevation ? station.navd88ToMllw(customElevationNav) : null
    // If display isn't wide enough, we won't show the legend or the mode bar, and disallow zoom/pan.
    const isNarrow = isSmallScreen()
    const tideMarkerSize = 10
    const [syzygyHelpCode, setSyzygyHelpCode] = useState<SyzygyCode | null>(null)
    const chartRef = useRef(null)

    const onModalClose = () => {
        setSyzygyHelpCode(null)
    }

    // Recall or initialize the set of traces that should not be visible in the graph.
    const getOrInitializeDaily = () => {
        const daily = storage.getDailyStorage(station.id, station.timeZone)
        if (daily.legendOnly) {
            return daily
        }
        // Not there yet, so initialize it.
        storage.setDailyStorage(
            station.id,
            {
                ...daily,
                legendOnly: [],
            },
            station.timeZone,
        )
        return storage.getDailyStorage(station.id, station.timeZone)
    }

    if (error) {
        return (
            <>
                <ErrorBlock error={error} />
            </>
        )
    } else if (loading) {
        return (
            <div style={{ textAlign: 'center' }}>
                <br />
                <br />
                <br />
                <Spinner animation='border' variant='primary' />
                <br />
                <br />
                <br />
            </div>
        )
    }

    const placement = getResponsivePlacement(!isNarrow) // determine key pixel locations

    // Build a dataset to use in addition to the supplied data, with the expected structure.  This is data
    // that it's more practical (or necessary in the case of customElevation) to build here in the frontend.
    const localDataset = buildLocalDataSet(
        data.blob,
        station,
        data.highest_annual_prediction,
        customElevationMllw,
    )

    // We only include the values in parens when in non-narrow screen. In narrow mode, title is shown in tooltip and values are redundant.
    const recordTideTitle =
        `Record Tide ${format(toDate(station.recordTideDate, station.timeZone), 'MMM d, yyyy')}` +
        (isNarrow ? '' : ` (${station.recordTideMllw()}')`)
    const firstDate = parseISO(data.blob[0][0] as string, inTimeZone)
    const highestAnnualTitle =
        `${firstDate.getFullYear()} Highest Predicted` +
        (isNarrow ? '' : ` (${data.highest_annual_prediction}')`)
    const customElevationTitle = 'Custom Elevation ' + (isNarrow ? '' : `(${customElevationMllw}')`)
    const showingWind =
        data.dimensions.includes(Dimension.WindSpeeds) ||
        data.dimensions.includes(Dimension.ForecastWindSpeeds)

    const onEvents = {
        click: (param: any) => {
            if (param.componentType === 'series') {
                if (param.seriesName === 'syzygy') {
                    const code: unknown = param.data?.code
                    if (isSyzygyCode(code)) {
                        // Put the selected code (e.g. FM) in state to trigger the modal popup.
                        setSyzygyHelpCode(code)
                    }
                }
            } else if (param.componentType === 'legend') {
                let legendId = 0
                for (const leg of legend) {
                    if (leg.name === param.value) {
                        legendId = leg.legendId
                        break
                    }
                }
                if (legendId > 0) {
                    const stationDaily = getOrInitializeDaily()
                    if (!stationDaily.legendOnly.includes(legendId)) {
                        stationDaily.legendOnly.push(legendId)
                    } else {
                        stationDaily.legendOnly = stationDaily.legendOnly.filter(
                            (v: number) => v !== legendId,
                        )
                    }
                    storage.setDailyStorage(station.id, stationDaily, station.timeZone)
                }
            }
        },
    }

    // Build the series and legend arrays.
    interface LegendItem {
        name?: string
        legendId: number
        icon?: string
        sortValue?: number
    }
    const series: any[] = []
    const legend: LegendItem[] = []

    if (data.syzygy) {
        series.push({
            type: 'scatter',
            xAxisIndex: 0,
            yAxisIndex: 0,
            data: buildSyzygyData(data.syzygy, data.blob, placement.gridWidthPix, inTimeZone),
            name: 'syzygy', // for this one, name is only needed for click handling
            tooltip: {
                trigger: 'item',
                // For these events we pull the data from the syzygy object using the x datetime value.
                formatter: (param: any) => {
                    const dtStr = format(
                        parseISO(param.data.realDt, inTimeZone),
                        'ccc, MMM d, yyyy h:mm aaa',
                    )
                    const code: unknown = param.data.code // hoist so guard works with x.y.z form
                    const name = isSyzygyCode(code) ? SyzygyConfig[code].name : '??'
                    return `${name}: ${dtStr}<br>Click for more.`
                },
            },
        })
    }

    series.push({
        type: 'line',
        xAxisIndex: 1,
        yAxisIndex: 1,
        datasetIndex: 1,
        name: recordTideTitle,
        encode: { x: Dimension.DateTime, y: Dimension.RecordTide },
        symbol: 'none',
        color: RecordTideColor,
        tooltip: { show: isNarrow },
        sortValue: station.recordTideMllw(),
    })
    legend.push({
        name: recordTideTitle,
        legendId: LegendId.RecordTide,
        sortValue: station.recordTideMllw() ?? 0,
    })

    series.push({
        type: 'line',
        xAxisIndex: 1,
        yAxisIndex: 1,
        datasetIndex: 1,
        name: highestAnnualTitle,
        encode: { x: Dimension.DateTime, y: Dimension.HighestAnnualPredicted },
        symbol: 'none',
        color: HighestAnnualPredictedColor,
        tooltip: { show: isNarrow },
        sortValue: data.highest_annual_prediction,
    })
    legend.push({
        name: highestAnnualTitle,
        legendId: LegendId.HighestAnnualPredicted,
        sortValue: data.highest_annual_prediction,
    })

    if (customElevationMllw != null) {
        series.push({
            type: 'line',
            xAxisIndex: 1,
            yAxisIndex: 1,
            datasetIndex: 1,
            name: customElevationTitle,
            encode: { x: Dimension.DateTime, y: Dimension.CustomElevation },
            symbol: 'none',
            color: CustomElevationColor,
            tooltip: { show: isNarrow },
            sortValue: customElevationMllw,
        })
        legend.push({
            name: customElevationTitle,
            legendId: LegendId.CustomElevation,
            sortValue: customElevationMllw,
        })
    }

    // series order drives tooltip display order and legend order drives legend display order,
    // so sort the unpredictable ones now, high-to-low. The rest are in a logical permanent order.
    series.sort((a, b) => b.sortValue - a.sortValue)
    legend.sort((a, b) => (b.sortValue ?? 0) - (a.sortValue ?? 0))

    if (data.dimensions.includes(Dimension.HistTides)) {
        series.push({
            type: 'line',
            xAxisIndex: 1,
            yAxisIndex: 1,
            datasetIndex: 0,
            name: ObservedTideTitle,
            encode: { x: Dimension.DateTime, y: Dimension.HistTides },
            smooth: true,
            symbol: hiloMode ? 'circle' : 'none',
            connectNulls: false,
            symbolSize: tideMarkerSize,
            color: ObservedTideColor,
            label: {
                show: hiloMode,
                position: [-5, -15],
                formatter: (p: any) => `${p.data[p.encode.y[0]]}'`,
                color: ObservedTideColor,
            },
        })
        legend.push({ name: ObservedTideTitle, legendId: LegendId.ObservedTide })
    }
    if (data.dimensions.includes(Dimension.AstroTides)) {
        series.push({
            type: 'line',
            xAxisIndex: 1,
            yAxisIndex: 1,
            datasetIndex: 0,
            name: PredictedTideTitle,
            encode: { x: Dimension.DateTime, y: Dimension.AstroTides },
            smooth: true,
            symbol: hiloMode ? 'circle' : 'none',
            connectNulls: false,
            symbolSize: tideMarkerSize,
            color: PredictedTideColor,
            label: {
                show: hiloMode,
                position: [-5, -15],
                color: PredictedTideColor,
                formatter: (p: any) => {
                    // Only show label if no obs tide or projected tide labels are shown.
                    const otherLabels = [Dimension.HistTides, Dimension.ProjectedStormTide].some(
                        (dim) => {
                            const ndx = data.dimensions.indexOf(dim)
                            return ndx >= 0 && p.data[ndx] !== null
                        },
                    )
                    return otherLabels ? '' : `${p.data[p.encode.y[0]]}'`
                },
            },
        })
        legend.push({ name: PredictedTideTitle, legendId: LegendId.PredictedTide })
    }
    if (data.dimensions.includes(Dimension.RecordedStormSurge)) {
        series.push({
            type: 'line',
            xAxisIndex: 1,
            yAxisIndex: 1,
            datasetIndex: 0,
            name: RecordedStormSurgeTitle,
            encode: { x: Dimension.DateTime, y: Dimension.RecordedStormSurge },
            smooth: true,
            symbol: hiloMode ? 'circle' : 'none',
            connectNulls: false,
            color: RecordedStormSurgeColor,
        })
        legend.push({ name: RecordedStormSurgeTitle, legendId: LegendId.RecordedStormSurge })
    }
    if (data.dimensions.includes(Dimension.ProjectedStormTide)) {
        series.push({
            type: 'line',
            lineStyle: { type: 'dashed' },
            xAxisIndex: 1,
            yAxisIndex: 1,
            datasetIndex: 0,
            name: ProjectedStormTideTitle,
            encode: { x: Dimension.DateTime, y: Dimension.ProjectedStormTide },
            smooth: true,
            symbol: hiloMode ? 'circle' : 'none',
            connectNulls: false,
            color: ProjectedStormTideColor,
            label: {
                show: hiloMode,
                position: [-5, -15],
                color: ProjectedStormTideColor,
                formatter: (p: any) => `${p.data[p.encode.y[0]]}'`,
            },
        })
        legend.push({ name: ProjectedStormTideTitle, legendId: LegendId.ProjectedStormTide })
    }
    if (data.dimensions.includes(Dimension.ProjectedStormSurge)) {
        series.push({
            type: 'line',
            lineStyle: { type: 'dashed' },
            xAxisIndex: 1,
            yAxisIndex: 1,
            datasetIndex: 0,
            name: ProjectedStormSurgeTitle,
            encode: { x: Dimension.DateTime, y: Dimension.ProjectedStormSurge },
            smooth: true,
            symbol: hiloMode ? 'circle' : 'none',
            connectNulls: false,
            color: ProjectedStormSurgeColor,
        })
        legend.push({ name: ProjectedStormSurgeTitle, legendId: LegendId.ProjectedStormSurge })
    }
    if (data.dimensions.includes(Dimension.WindGusts)) {
        series.push({
            type: 'scatter',
            xAxisIndex: 2,
            yAxisIndex: 2,
            datasetIndex: 0,
            name: WindGustTitle,
            encode: { x: Dimension.DateTime, y: Dimension.WindGusts },
            symbol: `image://${BlueArrow}`,
            color: WindGustColor,
            symbolRotate: (_: unknown, params: any) =>
                toEchartDegrees(params.data[data.dimensions.indexOf(Dimension.WindDir)]),
        })
        legend.push({
            name: WindGustTitle,
            icon: 'image://' + BlueArrow,
            legendId: LegendId.WindGust,
        })
    }
    if (data.dimensions.includes(Dimension.WindSpeeds)) {
        series.push({
            type: 'scatter',
            xAxisIndex: 2,
            yAxisIndex: 2,
            datasetIndex: 0,
            name: WindSpeedTitle,
            encode: { x: Dimension.DateTime, y: Dimension.WindSpeeds },
            symbol: 'image://' + GreenArrow,
            color: WindSpeedColor,
            symbolRotate: (_: unknown, params: any) =>
                toEchartDegrees(params.data[data.dimensions.indexOf(Dimension.WindDir)]),
        })
        legend.push({
            name: WindSpeedTitle,
            icon: 'image://' + GreenArrow,
            legendId: LegendId.WindSpeed,
        })
    }
    if (data.dimensions.includes(Dimension.ForecastWindSpeeds)) {
        series.push({
            type: 'scatter',
            xAxisIndex: 2,
            yAxisIndex: 2,
            datasetIndex: 0,
            name: ForecastWindSpeedTitle,
            encode: { x: Dimension.DateTime, y: Dimension.ForecastWindSpeeds },
            symbol: 'image://' + BlackArrow,
            symbolRotate: (_: unknown, params: any) =>
                toEchartDegrees(params.data[data.dimensions.indexOf(Dimension.ForecastWindDir)]),
            color: ForecastWindSpeedColor,
        })
        legend.push({
            name: ForecastWindSpeedTitle,
            icon: 'image://' + BlackArrow,
            legendId: LegendId.WindForecast,
        })
    }

    const formatTooltip = (params: any) => {
        // There's a param for each tooltip-enabled series that contains data associated with the Y axis under the cursor.
        // I hate building every possible tooltip with one function, but if I define the tooltips
        // at the series level, then I can't find a way to format the datetime.
        // First, some ugliness to pull the datetime for this point in the chart. Could use any param.
        const dt = parseISO(params[0].data[0], inTimeZone) // params[0].data[params[0].encode.x[0]]
        let buffer = ''
        for (const p of params) {
            // p.data is an array where [0] is the y value (dt) and others are the values under the cursor on the yaxis, in series order.
            // p.encode is an object with keys for x and y. Here we only care about y[0], which is the index of the dimension
            // for which we are building a tooltip. This means it's also the index into p.data for the value of that dimension.
            const dimIndex = p.encode.y[0]
            const val = p.data[dimIndex] // data[0] is the datetime, and data[1...] are the values for the dimensions.
            if (val != null) {
                buffer += `<br/>${p.marker} ${p.seriesName}: `
                const dimName = p.dimensionNames[dimIndex]
                if ([Dimension.WindGusts, Dimension.WindSpeeds].includes(dimName)) {
                    const deg = p.data[data.dimensions.indexOf(Dimension.WindDir)]
                    buffer += `${val} mph from ${deg ? degreesToDir(deg) : ''}`
                } else if (dimName === Dimension.ForecastWindSpeeds) {
                    const deg = p.data[data.dimensions.indexOf(Dimension.ForecastWindDir)]
                    buffer += `${val} mph from ${deg ? degreesToDir(deg) : ''}`
                } else if (dimName === Dimension.HistTides) {
                    const label = p.data[data.dimensions.indexOf(Dimension.HistTidesLabels)]
                    buffer += `${val}' ${label ?? ''}`
                } else if (dimName === Dimension.AstroTides) {
                    const label = p.data[data.dimensions.indexOf(Dimension.AstroTidesLabels)]
                    buffer += `${val}' ${label ?? ''}`
                } else {
                    buffer += `${val}'`
                }
            }
        }
        return buffer ? format(dt, 'ccc, MMM d, yyyy h:mm aaa') + buffer : ''
    }

    // this helps the 2 or 3 grids to line up on the x axis
    const minDate = data.blob.length > 0 ? data.blob[0][0] : null // first datetime in the blob
    const stationDaily = getOrInitializeDaily()

    const options = {
        backgroundColor: PlotBgColor,
        grid: buildGridLayout(showingWind, placement, GridBgColor),
        title: [
            {
                text: `Tides at ${station.waterStationName}`,
                subtext: data.subtitle,
                subtextStyle: { fontWeight: 'bolder', lineHeight: 6 },
            },
            ...(!isNarrow ?
                [
                    {
                        text: 'Click lines below to toggle visibility.',
                        left: placement.legendLeftPix,
                        top: '20%',
                        textStyle: { fontSize: '.8em', fontWeight: 'bold' },
                    },
                ]
            :   []),
        ],
        tooltip: {
            trigger: 'axis',
            formatter: formatTooltip,
            order: 'seriesAsc',
            position: function (pt: [number, number], _: unknown, domElement: HTMLElement) {
                // Prevent tooltip from partial obstruction. Keep to right of cursor as long as possible.
                // We want upper left to be 20 pix right and below mouse.
                const avail = document.body.clientWidth
                const need = pt[0] + 20 + domElement.offsetWidth + placement.leftColWidthPix
                const short = Math.max(need - avail, 0)
                return [pt[0] + 20 - short, pt[1] + 20]
            },
            textStyle: { fontSize: isNarrow ? 11 : 14 },
        },

        legend: {
            top: '25%',
            left: placement.legendLeftPix,
            orient: 'vertical',
            borderWidth: 2,
            data: !isNarrow ? legend : [],
            // Gray out legend items (which hides the series) if user has turned them off.
            selected: legend.reduce<Record<string, boolean>>((acc, item) => {
                if (item.name != null) {
                    acc[item.name] = !stationDaily.legendOnly.includes(item.legendId)
                }
                return acc
            }, {}),
            triggerEvent: true,
            formatter: (name: string) => {
                if (name.startsWith('Wind ')) {
                    return `${name} (points downwind)`
                }
                return name
            },
        },
        xAxis: [
            {
                type: 'time',
                gridIndex: 0,
                splitLine: {
                    show: false,
                },
                axisLabel: { formatter: '' }, // do not show the labels for the syzygy symbols
                min: minDate,
            },
            {
                type: 'time',
                gridIndex: 1,
                splitLine: {
                    show: true,
                    lineStyle: {
                        color: gridLineDarkColor,
                        type: 'solid',
                    },
                },
                axisLabel: { hideOverlap: true, formatter: showingWind ? '' : xAxisFormat },
                minorTick: { show: true, splitNumber: 2, length: 0 },
                minorSplitLine: { show: true, lineStyle: { color: gridLineLightColor } },
                min: minDate,
            },
            ...(showingWind ?
                [
                    {
                        type: 'time',
                        gridIndex: 2,
                        axisLabel: {
                            hideOverlap: true,
                            formatter: xAxisFormat,
                        },
                        splitLine: {
                            show: true,
                            lineStyle: {
                                color: gridLineDarkColor,
                                type: 'solid',
                            },
                        },
                        minorTick: { show: true, splitNumber: 2, length: 0 },
                        minorSplitLine: { show: true, lineStyle: { color: gridLineLightColor } },
                        min: minDate,
                    },
                ]
            :   []),
        ],
        yAxis: [
            {
                // This is for the Syzygy symbols.
                type: 'value',
                gridIndex: 0,
                min: 1,
                max: 1,
                interval: 0,
            },
            {
                type: 'value',
                name: 'Tide Level (MLLW feet)',
                nameLocation: 'center',
                nameRotate: 90,
                nameTextStyle: { fontWeight: 'bold' },
                gridIndex: 1,
                splitLine: {
                    show: true,
                    lineStyle: {
                        color: gridLineDarkColor,
                        type: 'solid',
                    },
                },
            },
            ...(showingWind ?
                [
                    {
                        type: 'value',
                        name: 'Wind Speed (MPH)',
                        nameLocation: 'center',
                        nameRotate: 90,
                        nameTextStyle: { fontWeight: 'bold' },
                        gridIndex: 2,
                        min: 0,
                        splitLine: {
                            show: true, // Optional: make vertical lines dark too
                            lineStyle: {
                                color: gridLineDarkColor,
                                width: 1,
                            },
                        },
                    },
                ]
            :   []),
        ],
        dataset: [{ source: data.blob, dimensions: data.dimensions }, localDataset],
        series: series,
        dataZoom: [
            { type: 'slider', xAxisIndex: showingWind ? [0, 1, 2] : [0, 1], show: !isNarrow },
        ],

        toolbox: [
            {
                show: !isNarrow,
                feature: {
                    restore: {},
                    saveAsImage: {
                        show: true,
                        title: 'Save as Image',
                        name: `tides_${format(TZDate.tz(station.timeZone), 'yyyyMMdd')}`,
                        type: 'png',
                    },
                },
                iconStyle: { borderColor: '#000' },
            },
        ],
    }

    return (
        <>
            <ReactECharts
                ref={chartRef}
                option={options}
                onEvents={onEvents}
                style={{ height: '65vh' }}
                notMerge={true}
                opts={{
                    renderer: 'canvas', // or 'svg'
                    locale: 'EN',
                }}
            />
            <p style={{ fontSize: '.9em', fontWeight: 700, textAlign: 'center' }}>
                Times are shown in station local time ({station.timeZone}).
                <br />
                Tide and wind observation data may be missing due to equipment maintenance,
                equipment failure or power failure.
            </p>
            {syzygyHelpCode && <SyzygyPopup code={syzygyHelpCode} onClose={onModalClose} />}
        </>
    )
}
