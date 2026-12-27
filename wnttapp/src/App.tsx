// Importing this here ensures that the CSS is applied globally.
import './css/App.css'
// uncomment to show bootstrap debug
//import './css/bs-breakpoint.css'
import { useEffect, useState } from 'react'
import AppTop from './AppTop'
import AppBottom from './AppBottom'
import * as storage from './storage'
import { AppContext } from './AppContext'
import { Page, WELLS_STATION_ID } from './utils'
import type { LatLng } from './types'
import type Station from './Station'
import useStations from './useStations'

export default function App() {
    /////////////////////////////////////////////
    // Set up state.
    const isSpecial = (import.meta.env.VITE_SPECIAL ?? '0') === '1'
    const [special, setSpecial] = useState(isSpecial) // temporary dev hack
    const [curPage, setCurPage] = useState<number>(Page.Home)
    const [returnPage, setReturnPage] = useState<number | null>(null)

    // Initial station will be the one stored, or null by default.
    const mainStore = storage.getMainStorage()

    // In multi-reserve mode, there is no default station.
    const stationId = mainStore.stationId ?? (isSpecial ? null : WELLS_STATION_ID)

    const [station, setStation] = useState<Station | null>(null)
    const [customElevationNav, setCustomElevationNav] = useState<number | null | undefined>(
        undefined,
    )
    const [customLocation, setCustomLocation] = useState<LatLng | null | undefined>(undefined)
    const now = new Date().toISOString()
    if (!mainStore.uid) {
        const userId = mainStore.uid ?? crypto.randomUUID().substring(0, 13) // unique enough for our purpose
        storage.setMainStorage({
            ...mainStore,
            uid: userId,
            since: now,
        })
    } else if (!mainStore.since) {
        storage.setMainStorage({ ...mainStore, since: now })
    }

    // Note this will usually be loading and return null data on the very 1st pass.
    // When fetch is done, it will trigger rerender on this component, and we'll get it that time.
    const { data, error: fatalError } = useStations()
    const stationsData = data?.stations
    const banner = data?.banner

    // temporary dev hack
    const toggleSpecial = () => {
        setSpecial(!special)
    }

    // All navigation is done with this.
    const gotoPage = (page: number, returnPage?: number | null) => {
        setCurPage(page)
        setReturnPage(returnPage || null)
    }

    // handler for user selecting a station
    const onStationSelected = (sid: string) => {
        setStation(stationsData[sid])
        storage.setMainStorage({ ...mainStore, stationId: sid })
        const storedOptions = storage.getPermanentStorage(sid)
        setCustomElevationNav(storedOptions.customElevationNav)
        setCustomLocation(storedOptions.customLocation)
    }

    // handler for user setting custom elevation
    const onCustomElevationSet = (navd88Value: number | null, location: LatLng | null) => {
        if (navd88Value !== undefined && station != null) {
            setCustomElevationNav(navd88Value)
            setCustomLocation(location)
            const storedOptions = storage.getPermanentStorage(station.id)
            const options = station.stationOptionsWithDefaults(storedOptions)
            storage.setPermanentStorage(station.id, {
                ...options,
                customElevationNav: navd88Value,
                customLocation: location,
            })
        }
    }

    useEffect(() => {
        console.log(`WNTT Startup, build ${import.meta.env.VITE_APP_VERSION}`)
    }, [])

    // Set the station if we have the id and have loaded the station configs.  Should only happen
    // during initial renders.
    if (stationId && station == null && stationsData != null) {
        onStationSelected(stationId)
    }

    return (
        <AppContext.Provider
            value={{
                sessionId: mainStore.session ?? '?',
                stationsData,
                station,
                onStationSelected,
                banner,
                gotoPage,
                customElevationNav,
                onCustomElevationSet,
                customLocation,
                fatalError,
                special,
                toggleSpecial,
            }}>
            <div className='App app-box'>
                <AppTop page={curPage} gotoPage={gotoPage} />
                <AppBottom page={curPage} returnPage={returnPage} gotoPage={gotoPage} />
            </div>
        </AppContext.Provider>
    )
}
