import { ListGroup, Row, Col } from 'react-bootstrap'
import Container from 'react-bootstrap/Container'
import { SimpleLink, Link } from './Links'
import type { GotoPage } from './types'
import SemiHigh from './images/declination-high.webp?inline'
import SemiLow from './images/declination-low.webp?inline'
import Bulges from './images/tidal-bulges.svg'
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
                    its orbit around the Earth, about 27 days, its gravity drives the tides. The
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
                    Here the Sun will have its greatest effect, either to enhance or partially
                    offset the Moon&apos;s gravitational pull.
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
                    side of the Earth facing the Moon, and one on the opposite side. The Moon pulls
                    the half of the Earth facing it slightly harder than it pulls the Earth&apos;s
                    center, so water on that half &quot;slides&quot; toward the point closest to the
                    Moon and forms a bulge. The far half is pulled slightly less than the center, so
                    as the Earth falls toward the Moon, that water gets left behind and gathers at
                    the point farthest from the Moon, forming a similar but slightly smaller bulge.
                </p>
                <img className='py-2 block-img' src={Bulges} />
                <div className='text-center fst-italic fs-6 mb-3'>
                    Tidal bulges on both sides of the Earth (not to scale)
                </div>
                <p className='fw-bold'>Two Tides a Day?</p>
                <p>
                    If you live in Maine, or on most U.S. coasts, you may have noticed that there
                    are usually two high tides per day rather than just one. Tides with this pattern
                    are called <span className='fw-bold'>semidiurnal tides</span>, meaning
                    &quot;twice daily&quot;. The main driver for semidiurnal tides is the presence
                    of these two tidal bulges. As the Earth rotates, every coast line on Earth
                    except in the polar regions passes through both bulges each{' '}
                    <span className='fw-bold'>lunar day</span>. (A lunar day, also called a tidal
                    day, lasts about 24 hours and 50 minutes. That&apos;s because the Moon moves
                    along its orbit while the Earth turns, so the Earth has to turn a bit farther to
                    &apos;catch up&apos; and bring the Moon back to the same position overhead.) So
                    why then do some locations, like much of the Gulf of Mexico, have a{' '}
                    <span className='fw-bold'>diurnal</span> tide -- only one per day? It depends on
                    the physical characteristics of the local ocean basin. While the Sun and Moon
                    act on all the world&apos;s oceans in the same way, what differs is how each
                    body of water responds. Like water sloshing in a bathtub, every ocean basin,
                    gulf and bay has natural rhythms set by its shape, size and depth. These
                    determine which parts of the tidal forces it amplifies and which it dampens.
                    Where a body of water dampens the twice-daily rhythm, the once-daily effect of
                    the Moon&apos;s declination (explained below) is all that remains.
                </p>
                <p className='fw-bold'>Lunar Declination and Diurnal Inequality</p>
                <p>
                    In some places, including Maine, every other high tide is sometimes higher than
                    those in between. This is called{' '}
                    <span className='fw-bold'>diurnal inequality</span>. In other places, this
                    effect can be much greater than in Maine, and those are called{' '}
                    <span className='fw-bold'>mixed semidiurnal</span> tides. Why does this happen?
                    In Maine (at 43°N), when the Moon crosses the equator, both high tides are
                    roughly equidistant from the respective tidal bulges, resulting in nearly equal
                    levels:
                </p>
                <Row className='align-items-center my-2'>
                    <Col className='xcol-4'>
                        <img className='py-2 block-img' src={Lunar1} />
                        <div className='text-center fst-italic fs-6 mb-3'>
                            The Moon is over the equator, and Maine is facing the Moon. Note the
                            distance from the facing tidal bulge.
                        </div>
                    </Col>
                    <Col className='xcol-4'>
                        <img className='py-2 block-img' src={Lunar2} />
                        <div className='text-center fst-italic fs-6 mb-3'>
                            12 hours 25 minutes later, now facing away from the Moon, Maine is the
                            same distance from the other tidal bulge.
                        </div>
                    </Col>
                    <Col className='xcol-4'>
                        <img className='py-2 block-img' src={SemiLow} />
                        <div className='text-center fst-italic fs-6 mb-3'>
                            Low declination means high tides are roughly equal
                        </div>
                    </Col>
                </Row>
                <p>
                    But the Moon doesn&apos;t stay over the equator. Over its 27-day orbit, it
                    swings from north of the equator to south and back. Its angle north or south of
                    the equator is called its <span className='fw-bold'>declination</span>. Once
                    each tidal lunar day, we pass near the middle of one bulge as we face the Moon,
                    and 12 hours 25 minutes later we pass only along the edge of the other, so one
                    high tide is higher than the other:
                </p>
                <Row className='align-items-center my-2'>
                    <Col className='xcol-4'>
                        <img className='py-2 block-img' src={Lunar3} />
                        <div className='text-center fst-italic fs-6 mb-3'>
                            The Moon is near its greatest possible declination, 28.5°, and Maine is
                            facing the Moon.
                        </div>
                    </Col>
                    <Col className='xcol-4'>
                        <img className='py-2 block-img' src={Lunar4} />
                        <div className='text-center fst-italic fs-6 mb-3'>
                            12 hours 25 minutes later, Maine is facing away from the Moon, and is
                            much farther from the center of the other tidal bulge.
                        </div>
                    </Col>
                    <Col className='xcol-4'>
                        <img className='py-2 block-img' src={SemiHigh} />
                        <div className='text-center fst-italic fs-6 mb-3'>
                            High declination means unequal high tides.
                        </div>
                    </Col>
                </Row>
                <p>
                    The Gulf of Maine strongly amplifies the twice-daily tide but not the once-daily
                    effect of declination, so diurnal inequality is modest compared with our roughly
                    9-foot tide range.{' '}
                </p>
                <p className='fw-bold'>Sources:</p>
                <ListGroup className='mb-3'>
                    <ListGroup.Item>
                        <SimpleLink href='https://science.nasa.gov/moon/tides/' />
                    </ListGroup.Item>
                    <ListGroup.Item>
                        <Link
                            text='Tidal Inequalities'
                            href='https://tidesandcurrents.noaa.gov/restles4.html'
                        />
                    </ListGroup.Item>
                    <ListGroup.Item>
                        <Link
                            text='
                    Types and Causes of Tidal Cycles'
                            href='https://oceanservice.noaa.gov/education/tutorial_tides/tides07_cycles.html'
                        />
                    </ListGroup.Item>
                    <ListGroup.Item>
                        <Link
                            text='Tides and Water Levels'
                            href='https://oceanservice.noaa.gov/education/tutorial_tides/tides06_variations.html'
                        />
                    </ListGroup.Item>
                </ListGroup>
            </Row>
            <GoBack gotoPage={gotoPage} returnPage={returnPage} />
        </Container>
    )
}
