// One line per unordered pair with a strange glove. The two letters specify
// approach and counterstroke. The last directive is a playable finisher.
// A star exchanges the carrier and payload. Row order never determines moves.
const strangeScores={
fuse:`
hook GR sling Chain Fuse
launch AH ladder Skyrocket Barrage
ember PL mine Powder Trail
frost FC prison Time Bomb Coffin
spark DX swarm Live Wire
quake JS fault Earth Penetrator
phoenix AW rain Phoenix Payload
gravity GC vortex Reactor Core
tiger VB hunt Mine Hunter
rocket DL rail Piercing Missile
solar PH nova Solar Timer
shark JR tide Homing Mine
fuse RB ring Ten Thousand Firecrackers`,
maw:`
hook GR jaws Deadly Bait
launch AH slam Swallow the Sky
ember DC crush Hell’s Belly
frost PS divide Frostfang Split
spark VX hunt Lightning Hunt
quake GS fault Faultline Jaws
phoenix JW spiral Phoenix Fangs
gravity PC vortex Bottomless Maw
tiger FB swarm Hungry Pack
rocket PL rail Jet Jaws
solar JH nova Sun Eater
shark FR tide Sea of Teeth
fuse RB volley Spitfire
maw GX cross Twin Jaws of Death`,
slime:`
hook PR pendulum Killer Gum
launch AB ladder Springboard
ember DH bloom Magma Slime
frost FS divide Shattered Slime
spark VL swarm Static Spores
quake JS slam Quake Rebound
phoenix JX rain Phoenix Egg
gravity PR vortex Bottomless Sludge
tiger FX hunt Sticky Ambush
rocket DX rail Glue Cannon
solar PW ring Crystal Halo
shark JW tide Jade Flood
fuse RB ricochet Chain Bubbles
maw GH jaws* Lethal Tongue
slime VB volley Bubble Division`,
voodoo:`
hook GR pendulum Puppet on a Hook
launch JH ladder Red Thread Stairway
ember PC mine Burning Thread
frost PC prison Frozen Stitch
spark VX swarm Thunder Veins
quake PS fault Earth Nail
phoenix AW bloom Stitch of Rebirth
gravity FC vortex Void Knot
tiger FX divide Tiger Unravels
rocket DL volley Rocket Nails
solar JW ring Eclipse Needles
shark FR jaws Shark Net
fuse RC crush Explosive Doll
maw GB hunt Sewn Shut
slime FB ricochet Elastic Puppet
voodoo PX cross Heartstrings`,
hourglass:`
hook DR recall Hook Yesterday
launch GH ladder Suspended Ascent
ember VW rail Backdraft
frost PS prison Eternal Winter
spark VX cross Two Seconds of Thunder
quake DC fault End of an Era
phoenix AR bloom Ashes Reborn
gravity GW vortex The Last Second
tiger FB hunt Hunting Yesterday
rocket PL volley Future Cannon
solar PH ring Sundial Reversal
shark DR tide Tides of Time
fuse RB recall Time Bomb
maw GC jaws Devour the Years
slime VB ricochet Drop of Time
voodoo FX pendulum Clockwork Puppet
hourglass RW gates Endless Cycle`,
dice:`
hook FR sling Six-Sided Hook
launch RH ladder High Roller
ember DB mine Burning Casino
frost RC prison Loaded Ice
spark PB swarm Thunder Bet
quake AS slam Broken Board
phoenix VS rain Second Chance
gravity GH vortex Void Wager
tiger RB hunt Six-Sided Pounce
rocket FB volley Six Barrels
solar DH nova Bet the Sun
shark GX tide Sunken Casino
fuse FL ricochet Fate Mines
maw GX jaws All In
slime VB bloom Lucky Gum
voodoo PS cross Six Fatal Nails
hourglass VR recall Reroll Fate
dice FW ring Double Sixes`,
thorn:`
hook GW sling Thorn Trap
launch VH ladder Sky Sprout
ember DL mine Carnivorous Inferno
frost GC prison Blood Lotus
spark AX swarm Charged Pollen
quake JL fault Thornwood
phoenix VW bloom Phoenix Blossom
gravity VR vortex Abyssal Roots
tiger FR hunt Jungle Ambush
rocket DH volley Rapid Thorns
solar JW nova Demon Sunflower
shark RW tide Predatory Kelp
fuse RB rain Ripe for Ruin
maw FC jaws Hungry Garden
slime JW ricochet Venom Seeds
voodoo RW cross Rose Stitch
hourglass RR recall Four Seasons of Decay
dice RW ring Lotus Gamble
thorn PW spiral Blossoms Devour Heaven`,
mirror:`
hook FR gates Hook Between Worlds
launch FH ladder Mirror Stairway
ember AH rail Burning Prism
frost VC prison Crystal Palace
spark FL cross Light Splitter
quake JW fault Shattered Sky
phoenix JS bloom Twin Reflections
gravity RW vortex Reflected Void
tiger DB hunt Tiger in the Glass
rocket FS volley Mirror Battery
solar PX nova Solar Focus
shark FS tide Nightmare Lake
fuse RB mine Hall of Mines
maw PH jaws Second Mouth
slime JB ricochet Rainbow Ricochet
voodoo FC divide Twisted Twins
hourglass PR recall Yesterday’s Mirror
dice PC ring Kaleidoscope
thorn GS rain Glass Thorns
mirror VW swarm Thousand Faces`,
magnet:`
hook GH pendulum Iron Reversal
launch DH ladder Magnetic Ascent
ember PS crush Induction Forge
frost PH prison Iron Coffin
spark VL rail Magnetic Cannon
quake RL fault Polar Shift
phoenix AW spiral Firebird Orbit
gravity FW vortex Magnetar Collapse
tiger JX hunt Iron Claws
rocket JH volley Guided Thunder
solar VH nova Solar Storm
shark GS tide Iron Tide
fuse VW mine Magnetic Minefield
maw RC jaws Scrap Crusher
slime AB ricochet Liquid Metal
voodoo JL cross Magnetic Spike
hourglass FW recall Time Polarity
dice PX ring Six Poles
thorn GH bloom Iron Blossom
mirror FL gates Magnetic Gate
magnet FB divide Polar Ruin`,
kraken:`
hook JC sling Kraken Anchor
launch AC ladder Sky Kraken
ember FL rail Lava Jets
frost AH prison Deep Freeze
spark FL swarm Eightfold Shock
quake PX fault Seabed Shatter
phoenix JH spiral Phoenix Waterspout
gravity PW vortex Endless Maelstrom
tiger DX hunt Night Hunt
rocket GB volley Eight-Gun Salute
solar GH nova Leviathan Eclipse
shark VC tide Burial at Sea
fuse GC crush Deep Sea Fuse
maw PW jaws Yawning Abyss
slime VX ricochet Rubber Arms
voodoo PC pendulum Puppet Master
hourglass JC recall Reverse Whirlpool
dice GW ring Six Arms of Fate
thorn GS bloom Hungry Anemone
mirror VC gates Mirror Tentacle
magnet DX divide Iron Shipwreck
kraken FS slam Eightfold Descent`,
saw:`
hook DR pendulum Chainsaw Swing
launch JX ladder Sky Saw
ember DH mine Burning Wheel
frost PC divide Ice Cutter
spark DW cross Electric Cross
quake DS fault Fault Blade
phoenix GB spiral Wheel of Rebirth
gravity VW vortex Gravity Grinder
tiger DC hunt Sawtooth Tiger
rocket RL rail Mach Blade
solar PW nova Serrated Sun
shark JH tide Steel Fin
fuse GS crush Powder Mill
maw GB jaws Mechanical Jaws
slime PB ricochet Wild Ricochet
voodoo PS slam Puppet Guillotine
hourglass FB recall Fatal Minute
dice GC ring Wheel of Death
thorn PS bloom Blood Garden
mirror DR gates Endless Sawmill
magnet GC wheel Magnetic Cage
kraken FH sling Demon Chainsaw
saw PW swarm Thousand Blades`,
wraith:`
hook VR sling Soul Guide
launch PW ladder Stairway to the Dead
ember GX mine Ghostfire
frost RS prison Frozen Spirits
spark VS cross Spectral Thunder
quake PH fault Open Grave
phoenix RC spiral Wandering Phoenix
gravity JB vortex Soul Well
tiger FW hunt Ghost Tiger
rocket DH rail Phantom Rush
solar RH nova Demons at Noon
shark DW tide Ghost Ship
fuse VS volley Ghost Battery
maw RS jaws Soul Eater
slime DB ricochet Restless Spirit
voodoo PS pendulum Possession
hourglass RH recall Return of the Dead
dice VH ring Six Paths
thorn JR bloom Red Spider Lily
mirror GX gates Mirror of Hell
magnet GC divide Out of Body
kraken PB slam Drowning Hands
saw DW wheel Soul Grinder
wraith VC swarm Night of a Hundred Demons`
};

