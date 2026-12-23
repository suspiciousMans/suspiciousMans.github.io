import PageHead from "../components/PageHead.jsx";
import SmartLink from "../components/SmartLink.jsx";
import Dithered from "../components/Dithered.jsx";
import { byId } from "../data/projects.js";

const WORLDS = [
    ["Farm", "index", "The starting world. Plant, water and harvest crops with a script that runs once, or every tick.", "JavaScript or Python"],
    ["Space", "space", "Automate a mining ship: cross an asteroid field, mine ore, and manage cargo and fuel.", "JavaScript"],
    ["Store", "store", "Run a shop: price goods, restock shelves and react to a market that moves on its own.", "JavaScript"],
    ["Factory", "factory", "Chain machines into a production line and keep it running. The most involved of the four.", "JavaScript"],
];

export default function AutoCode() {
    return (
        <>
            <PageHead title="AutoCode" aside={<div className="actions"><SmartLink className="btn btn-primary" href="/autocode/game.html">Play the full game</SmartLink></div>}>
                Write real JavaScript or Python and watch it run. Plant crops, pilot a mining ship, run a shop and automate a factory, all live in
                your browser.
            </PageHead>
            <section className="wrap">
                <SmartLink href="/autocode/game.html" tabIndex={-1} aria-hidden="true"><Dithered src={byId.autocode.image} ratio="16 / 8" eager /></SmartLink>
            </section>
            <section className="wrap">
                <h2 className="display display-md">Four worlds, one save.</h2>
                <p className="lede">Sell ore in the Store to buy ship upgrades in Space, and feed every crew from the Farm. The full game keeps all four behind one set of tabs, or you can open one on its own.</p>
                <ul className="more">
                    {WORLDS.map(([name, file, line, lang]) => (
                        <li key={name}>
                            <SmartLink href={`/autocode/${file}.html`}><h3>{name}</h3><p>{line}</p><span>{lang}</span></SmartLink>
                        </li>
                    ))}
                </ul>
            </section>
        </>
    );
}
