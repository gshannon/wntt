import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import Station, { type StationJson } from './Station'
import * as storage from './storage'
import { handleQueryError } from './queryError'

// Fetch station selection data from the server, and keep it cached for the app lifetime.
export default function useStations() {
    const mainStore = storage.getMainStorage()

    return useQuery({
        queryKey: ['station-all'],
        retry: false,
        // Prevent it ever refetching after an error. User must reload.
        refetchInterval: false,
        queryFn: async ({ signal }) => {
            return await axios
                .post<{ stations: Record<string, StationJson>; banner: string }>(
                    import.meta.env.VITE_API_STATIONS_URL,
                    {
                        version: import.meta.env.VITE_APP_VERSION,
                        // For logging...
                        uid: mainStore.uid ?? 'NONE',
                        session: mainStore.session,
                        started: mainStore.started,
                        screenWidth: window.innerWidth,
                    },
                    { signal },
                )
                .then((res) => {
                    // The API always sends a stations object on success. If the body is anything else
                    // (proxy/extension rewrite, stale cache, etc.), fail with a message that shows what arrived.
                    const stations = res.data?.stations
                    if (typeof stations !== 'object' || stations === null) {
                        const snippet = JSON.stringify(res.data)?.slice(0, 300)
                        throw new Error(`Unexpected /api/stations/ response body: ${snippet}`)
                    }
                    const asArray = Object.entries(stations).map(([id, stn]) => [
                        id,
                        Station.fromJson(id, stn),
                    ])
                    return { stations: Object.fromEntries(asArray), banner: res.data.banner }
                })
                .catch((error) =>
                    handleQueryError(error, {
                        operation: import.meta.env.VITE_API_STATIONS_URL,
                        mainStore,
                    }),
                )
        },
        staleTime: Infinity,
        gcTime: Infinity,
    })
}
