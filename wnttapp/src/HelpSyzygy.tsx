import { ListGroup, Row, Col } from 'react-bootstrap'
import Container from 'react-bootstrap/Container'
import { SimpleLink, Link } from './Links'
import type { GotoPage } from './types'
import SemiHigh from './images/declination-high.webp?inline'
import SemiLow from './images/declination-low.webp?inline'
import Lunar1 from './images/1-moon-equator-43N-facing-notitle.svg'
import Lunar2 from './images/2-moon-equator-43N-far-notitle.svg'
import Lunar3 from './images/3-moon-28.5N-43N-facing-notitle.svg'
import Lunar4 from './images/4-moon-28.5N-43N-far-notitle.svg'

type GoBackProps = { gotoPage: GotoPage; returnPage: number | null }

const GoBack = ({ gotoPage, returnPage }: GoBackProps) => {
    return returnPage ?
            <Row className='justify-content-start my-3'>
                <a
                    href='#'
                    onClick={() => {
                        gotoPage(returnPage)
                    }}>
                    Back to Graph
                </a>
            </Row>
        :   ''
}

export default function HelpSyzygy({ gotoPage, returnPage }: GoBackProps) {
    return (
        <Container>
            <GoBack gotoPage={gotoPage} returnPage={returnPage} />
            <Row className='justify-content-center fs-4 fw-bold my-3'>
                Tidal Influence of the Sun and Moon
            </Row>
            <Row className='justify-content-start mx-0 mb-3'>
                <p>
                    Tides are caused by the gravitational forces produced by the relative positions
                    of the Sun, Moon and Earth, and the rotation of the Earth. Symbols representing
                    key positions of the Sun and Moon are presented on the tide graph as a way to
                    better understand the tide patterns. While there are other drivers of coastal
                    flooding such as weather, local topography and sea level rise, in the lunar
                    month, the highest tides usually occur around New Moon and Full Moon.
                </p>
                <p>
                    The gravitational pull of the Moon is the primary force, and as it moves along
                    its orbit around the Earth, about 27 days, its gravity raises the tides. The
                    Moon&apos;s orbit is elliptical, so it isn&apos;t always the same distance from
                    Earth. At the closest point, or{' '}
                    <Link
                        href='https://www.timeanddate.com/astronomy/moon/lunar-perigee-apogee.html'
                        text='perigee'
                    />
                    , its pull is at its strongest.
                </p>
                <p>
                    The Sun&apos;s gravitational pull on Earth is far stronger than the Moon&apos;s,
                    but because the Sun is so much farther away, its pull varies much less from one
                    side of the Earth to the other. Since tides are caused by that difference, the
                    Sun&apos;s tidal effect is only about half the Moon&apos;s. Once per year, two
                    weeks after the Winter Solstice, Earth is at its closest point to the Sun, or{' '}
                    <Link href='https://simple.wikipedia.org/wiki/Perihelion' text='perihelion' />.
                    Here the Sun will have its greatest effect, either to enhance or cancel out the
                    Moon&apos;s gravitational pull.
                </p>
                <p>
                    When the Sun, Moon & Earth are in alignment, the pulls of the Sun and Moon
                    combine, causing higher high tides and lower low tides. This occurs around every
                    Full Moon and New Moon, and results in a{' '}
                    <Link
                        href='https://oceanservice.noaa.gov/facts/springtide.html'
                        text='spring tide'
                    />
                    . When perigee coincides with a Full or New Moon, the Moon will appear larger
                    than usual -- a <b>Supermoon</b>, and we get a{' '}
                    <Link
                        href='https://oceanservice.noaa.gov/facts/perigean-spring-tide.html'
                        text='perigean spring tide'
                    />
                    , also known as a{' '}
                    <Link href='https://en.wikipedia.org/wiki/King_tide' text='king tide' />.
                </p>
                <p>
                    A different effect occurs when the Sun and Moon are at a 90° angle as seen from
                    Earth, as happens at First Quarter and Last Quarter. This is a{' '}
                    <Link
                        href='https://oceanservice.noaa.gov/facts/springtide.html'
                        text='neap tide'
                    />
                    . In this case, the Sun&apos;s gravity partially cancels out that of the Moon,
                    and the tide range will be smaller -- lower highs and higher lows. See{' '}
                    <Link
                        href='https://science.nasa.gov/moon/tides/#h-here-comes-the-sun'
                        text='here'
                    />{' '}
                    for a helpful illustration.
                </p>
                <p>
                    Given all that, it follows that the highest tides should occur around New Moon
                    or Full Moon, when the Moon is near perigee, and even more so if the Earth is
                    near perihelion.
                </p>
                <p className='fw-bold'>Tidal Bulges</p>
                <p>
                    Did you know that there are always two tidal bulges? There&apos;s one on the
                    side of the Earth facing the moon, and one on the opposite side. The moon pulls
                    the half of the Earth facing it slightly harder than it pulls the Earth&apos;s
                    center, so water on that half &quot;slides&quot; toward the point closest to the
                    moon and forms a bulge. The far half is pulled slightly less than the center, so
                    as the Earth falls toward the moon, that water gets left behind and gathers at
                    the point farthest from the moon, forming a similar but slightly smaller bulge.
                    These bulges set the rhythm of the tides and explain why high tides vary from
                    day to day, but how high the tide actually gets at a given place depends mostly
                    on how the local ocean basin responds, which is why Maine&apos;s tides are many
                    times larger than the bulges themselves.
                </p>
                <p className='fw-bold'>Two Tides a Day?</p>
                <p>
                    If you live in Maine, or on most U.S. coasts, you may have noticed that there
                    are usually two high tides per day rather than just one. In Maine, they occur
                    about 12 hours 25 minutes apart. Tides with this pattern are called{' '}
                    <span className='fw-bold'>semidiurnal tides</span>, meaning &quot;twice
                    daily&quot;. Because the tides follow the Moon, and the Moon rises about 50
                    minutes later each day, the tides also arrive about 50 minutes later each day. A
                    full cycle of two highs and two lows takes about 24 hours and 50 minutes, called
                    a lunar day.
                </p>
                <p>
                    Why two high tides instead of one? As the Earth rotates, everyone except the
                    polar regions passes through both bulges each lunar day. So why do some
                    locations have a <span className='fw-bold'>diurnal</span> tide -- only one per
                    day? Much of the Gulf of Mexico is an example. The Sun and Moon act on all the
                    world&apos;s oceans in the same way; what differs is how each body of water
                    responds. Like water sloshing in a bathtub, every ocean basin, gulf and bay has
                    natural rhythms set by its shape, size and depth. These determine which parts of
                    the tidal forces it amplifies and which it dampens. The Gulf of Maine&apos;s
                    natural rhythm is close to the 12½-hour twice-daily tide, so it strongly
                    amplifies it. That&apos;s why our tides are large and why the Bay of Fundy, at
                    the gulf&apos;s northern end, has the highest tides in the world. Where a body
                    of water dampens the twice-daily tide instead, the once-daily effect of the
                    Moon&apos;s declination is all that remains, and the result is one tide a day.
                    For more, see{' '}
                    <Link
                        href='
                    https://oceanservice.noaa.gov/education/tutorial_tides/tides07_cycles.html'
                        text="
                    NOAA's Types and Causes of Tidal Cycles"
                    />
                    .
                </p>
                <p>
                    Why are the two high tides sometimes equal and sometimes unequal? When the Moon
                    crosses the equator, both Maine high tides are equidistant from the respective
                    tidal bulges, resulting in nearly equal levels.
                    <Row className='align-items-center my-2'>
                        <Col className='xcol-4'>
                            <img className='py-2 block-img' src={Lunar1} />
                            <div className='text-center fst-italic fs-6'>
                                The moon is over the equator, and Maine is facing the moon. Note the
                                distance from the facing tidal bulge.
                            </div>
                        </Col>
                        <Col className='xcol-4'>
                            <img className='py-2 block-img' src={Lunar2} />
                            <div className='text-center fst-italic fs-6'>
                                12 hours later, now facing away from the moon. Maine is the same
                                distance from the other tidal bulge.
                            </div>
                        </Col>
                        <Col className='xcol-4'>
                            <img className='py-2 block-img' src={SemiLow} />
                            <div className='text-center fst-italic fs-6'>
                                High tides are roughly equal
                            </div>
                        </Col>
                    </Row>
                    But the Moon doesn&apos;t stay over the equator. Over its 27.5 day orbit, it
                    swings from north of the equator to south and back. Its angle north or south of
                    the equator is called its <span className='fw-bold'>declination</span>. Once
                    each lunar day, we pass near the middle of one bulge as we face the moon, and
                    about 12 hours later we pass only along the edge of the other, so one high tide
                    is higher than the other. About two weeks later, when the Moon is south of the
                    equator, the pattern reverses, with similar results.
                    <Row className='align-items-center my-2'>
                        <Col className='xcol-4'>
                            <img className='py-2 block-img' src={Lunar3} />
                            <div className='text-center fst-italic fs-6'>
                                The moon is at its highest declination, 28.5°, and Maine is facing
                                the moon.
                            </div>
                        </Col>
                        <Col className='xcol-4'>
                            <img className='py-2 block-img' src={Lunar4} />
                            <div className='text-center fst-italic fs-6'>
                                12 hours later, Maine is facing away from moon, and is much farther
                                from the tidal bulge.
                            </div>
                        </Col>
                        <Col className='xcol-4'>
                            <img className='py-2 block-img' src={SemiHigh} />
                            <div className='text-center fst-italic fs-6'>
                                High tides are noticeably unequal.
                            </div>
                        </Col>
                    </Row>
                    On the tide graph, look for stretches where the high tides alternate higher and
                    lower, and stretches where they are nearly even, as illustrated above. This
                    difference between the day&apos;s two high tides is called the{' '}
                    <span className='fw-bold'>diurnal inequality</span>. On the Pacific coast it is
                    large, with the two high tides often differing by several feet. In Maine, the
                    Gulf of Maine strongly amplifies the twice-daily tide but not the once-daily
                    effect of declination, so the difference is modest compared with our roughly
                    9-foot tide range. The Moon&apos;s maximum declination itself varies over an
                    18.6-year cycle, from about 18° to about 28.5°. It peaked in 2024–2025, so the
                    difference between the day&apos;s two high tides has recently been near its
                    largest and will gradually shrink over the next nine years or so. The Sun&apos;s
                    declination has a similar but smaller effect, greatest near the solstices.
                </p>
                <p>Sources:</p>
                <ListGroup className='mb-3'>
                    <ListGroup.Item>
                        <SimpleLink href='https://science.nasa.gov/moon/tides/' />
                    </ListGroup.Item>
                    <ListGroup.Item>
                        <SimpleLink href='https://tidesandcurrents.noaa.gov/restles4.html' />
                    </ListGroup.Item>
                    <ListGroup.Item>
                        <SimpleLink href='https://oceanservice.noaa.gov/education/tutorial_tides/tides07_cycles.html' />
                    </ListGroup.Item>
                    <ListGroup.Item>
                        <div className='wrap-url'>
                            <SimpleLink href='https://oceanservice.noaa.gov/education/tutorial_tides/tides06_variations.html' />
                        </div>
                    </ListGroup.Item>
                </ListGroup>
            </Row>
            <GoBack gotoPage={gotoPage} returnPage={returnPage} />
        </Container>
    )
}
