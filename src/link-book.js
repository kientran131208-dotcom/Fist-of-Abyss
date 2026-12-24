// Each row contains two independent scores. Read down from #opening to
// the other glove for the first score, back up for the second. Identical
// gloves use left-first, right-first. See link-arts.js for the beat keys.
// Existing signature duos are implemented directly in glove-links.js.
const duetPages=`
#hook
hook Xh Gg = Twin Anchors|Rh Vk = Cast the Net
ember Nh Wb = Burning Rope|Fb Rh = Ember Pull
frost Yh Ki = Ice Anchor|Ii Nh = Ice Fishing
spark 7h Ce = Electric Trap|Xe Rh = Lightning Rod
quake Uh Tc = Stone Crusher|Qc Gh = Cave-In
phoenix Rh Ap = Fire Kite|Ap Yh = Catch the Phoenix
gravity Xh 2g = Spacetime Anchor|Gg Bh = Meteor Hook
tiger Nh St = Tiger Bait|Ht Uh = Barbed Claw
rocket Gh Lk = Siege Bow|Lk Rh = Spring Release
solar Rh Ps = Dawn’s Embrace|1s Xh = Solar Noose
shark 7h Hf = Shark Fishing|Lf Nh = Encircling Net
fuse Xh Dx = Mine Hook|Ix Rh = Trip Fuse
maw Uh Hm = Into the Maw|Mm Yh = Blood Thread
slime Bh Wl = Rubber Trap|Jl Gh = Taffy Pull
voodoo Mh 0v = Haunted String|4v Nh = Pull the Strings
hourglass Yh Zr = Memory Anchor|2r Rh = Recall the Past
dice Xh 6d = Six Links|6d Yh = Lucky Catch
thorn 7h In = Nettle Net|Qn Uh = Thorn Sickles
mirror Nh 1j = Guard Chain|Kj Xh = Shadow Catcher
magnet Uh Va = Polar Tension|Ga Rh = Magnetic Line
kraken Yh Ow = Octopus Hook|8w Nh = Giant Net
saw Xh By = Chainsaw Cord|Oy Rh = Blade Recall
wraith Rh 9z = Ghost Shackles|Xz Uh = Soul Tug
#launch
launch Au Tu = Ground Burst|Vk Bu = Wall Bounce
ember Ak 5b = Red Fireworks|Wb Tu = Ash Rebound
frost Uk Gi Ti = Ice Mallet|Gi Au = Frost Fountain
spark Vk Ce = Flash Round|Se Ak = Thunder Echo
quake Au Ec Tc = Pile Driver|Ec Vu = Upheaval
phoenix Qu Op = Feather Cyclone|Xp Tk = Phoenix Rebound
gravity Fu Gg = Meteor Dome|Gg Og Ak = Ground Cannon
tiger Ak Ht = Shadow Pounce|St Tu = Hoop Jump
rocket Au Lk = Air Cannon|Lk Tu = Double Shot
solar Tu 8s = Sun Bloom|Ps Qu = Rising Dawn
shark Au Of = Flying Fish|Lf Yf Tk = Wave Slam
fuse Vk Dx = Split Round|Mx Tu = Bouncing Shell
maw Au Tm Hm = Suspended Jaws|Hm Bk = Spit Bones
slime Ku Jl = Slime Cushion|Wl Au = Rubber Spring
voodoo Tu 0v = Sacrificial Doll|Mv Vu = Spring Puppet
hourglass Lk 2r = Back to Yesterday|Zr Au = Windup Clock
dice Vu 6d = Jumping Die|6d Tk = Lucky Hammer
thorn Ak In = Spike Barricade|Wn Qu = Stone Sprout
mirror Bu Kj = Mirror Spring|1j Vk = Glass Ricochet
magnet Vu Gg = Magnetic Suspension|Og Ek = Full Repulsion
kraken Au Xw = Waiting Arms|Gw Tu = Kraken Juggle
saw Tu Ky 8y = Steel Bloom|Uy Ak = Spring Saw
wraith Lk Sz = Soul Seeker|9z Au = Ghost Lift
#ember
ember Wb 5b = Purgatory|Cb 3x = Chain Burn
spark Fb Ce = Fire Conductor|Ge 3b = Ball Lightning
quake Wb Eb Qc = Kiln|Uc 8b = Firestone
phoenix Cb Ap = Blazing Wings|Pp 3b = Reborn in Ash
gravity Qb Wb Gg = Crater|1g Db = Star Furnace
tiger Wb Ht = Smoke Hunt|Kt 3b = Forest Fire
rocket Fb Lk = Heartseeker|Vk Ib = Firebomb
solar Mb Ps = Hearth|Os 8b = Burning Halo
shark Lb Hf = Grilled Fish|Of Wb = Oil Slick
fuse 7b Dx = Powder Cord|Ix Cb = Lit Fuse
maw Sb Hm = Coal Eater|Um 3b = Fire Breather
slime 8b Jl = Lava Rain|Wl Fb = Flaming Glue
voodoo Db 0v = Burning Doll|Mv 5b = Paper Offering
hourglass Mb 2r = Eternal Flame|Zr Wb = Old Hearth
dice Wb 6d = Scatter Coals|6d 8b = Six-Color Salute
thorn Cb In = Ash Sprout|7n Qb = Burning Briars
mirror Kb 1j = Glass Firewall|Uj Fb = Focusing Lens
magnet Ob Va = Heat Flash|Gg Va Tb = Induction Furnace
kraken Fb Xw = Flame Arms|Gw Wb = Boiling Point
saw Wb Oy = Serrated Pan|By 7b = Molten Steel
wraith Mb Sz = Vengeful Flame|Xz Ib = Will-o’-the-Wisp
#frost
frost Gi Ii To = Ice Tomb|7i 8o = Winter Glass
spark Ii Wi Ce = Storm Crystal|Xe Wi = Charged Hail
quake Fi Eo = Snowcap Collapse|Qc 5i = Avalanche
phoenix Gi Ei Ap = Breaking the Shell|Up Wi = Ash Winter
gravity 8i Gg = Snow Spiral|1g Qi = Ice Abyss
tiger 7i Ki Ht = Ice Hunt|St Ko = Icebreaker Claws
rocket Gi So Lk = Ice Cannon|Lk Ei Ti = Cold Comet
solar Wi Ps = Hot Spring|Os Fi = White Sun
shark Mi Of = Ice Fin|Lf Ei = Frozen Sea
fuse Ci Do = Delayed Freeze|Dx 5i = Snow Cannon
maw Ii Hm = Cold Fang Trap|Um Hm Fo = Crushed Ice
slime Fi Jl = Shaved Ice|Wl Ei = Sticky Glacier
voodoo Mi Gi 0v = Snow Doll|4v Gi = Winter Curse
hourglass Wi Zr = Dewfall|2r Ti = Frozen Moment
dice Ei 6d = Ice Table|6d Ko = Six Crystal Faces
thorn Ci Qn = Snow Thorns|In Gi = Frozen Briars
mirror Ki Fi 1j = Crystal Shield|Vj 8i = Winter Shards
magnet Ui Fi Va = Polar Ice|Og 5i = Magnetic Hail
kraken Fi Xw Gw = Under the Ice|Xw Gi Ti = Cold Undertow
saw 7i Bo = Lake Cutter|Oy Ui = Ice Teeth
wraith Mi 9z = Buried Spirit|Hz Qi = Frozen Steps
#spark
spark Ce 5e = Thunderstorm|1e Se = Capacitor
quake Xe Qc = Thunderquake|Ec Ge = Storm Spire
phoenix Ce Pp = Charged Feathers|Ap Op 5e = Sky Bolt
gravity Oe Gg = Eye of the Storm|Xg Ce = Magnetic Net
tiger Se Ce Ht = Lightning Pounce|Kt Ye = Volt Tiger
rocket Ce Lk = Piercing Arc|Bk Ve = Side Flash
solar Me Ce Ps = Life Current|Os Ce = Thunder Halo
shark Xe Ee Bf = Electric Eel|Yf 7e = Stun Net
fuse Ce Xe Ix = Shock Mine|Dx 8e = Pulse Bomb
maw Ge Hm = Numb Fangs|Hm Ce = Conductive Bite
slime 7e Jl = Charged Slime|Fl We = Storm Marsh
voodoo Ce 0v = Lightning Stitch|Mv Xe = Live Thread
hourglass Me Zr = Reverse Flash|2r Se = Late Thunder
dice Oe 6d = Dice Cage|6d Ce = Lightning Bet
thorn Ce Wn = Static Grass|7n 5e = Storm Vines
magnet Ge Va = Field Reversal|Xg Va Be = Arc Rail
kraken Ye Ce Ow = Numbing Tentacles|Gw 8e = Sea Thunder
saw Ce Ky = Electric Shears|Oy By Fe = Grinding Sparks
wraith Ee Sz = Ghost Bolt|Xz Me = Twin Conductors
#quake
quake Qc Ec = Aftershock|Gc Qc Tu = Fault Line
gravity Ec Og Gg = Sinkhole|Og Qc = Bedrock Crusher
tiger Qc Ht = Armor Claws|St Qc Tc = Mountain Stomp
rocket Uc Lk = Stonepiercer|Lk Qc Ec = Sonic Quake
solar Tc Ps = Jade Well|1s Ps Qc = Sun Pillar
shark Ec Yf = Stone Fin|Lf Qu = Land Shark
fuse Qc Ix = Deep Mines|Dx Tc = Siege Charge
maw Gc Tc Hm = Chasm|Um Ec = Armor Fangs
slime Tu Jl = Spring Floor|Wl Jl Qc = Sinking Ground
voodoo Mc Qc 0v = Stone Effigy|4v Tc = Mountain Ward
hourglass Ec 2r = Inverted Strata|Zr Qc = Crack in Time
dice Qc 6d = Stone Die|6d Eu = Magnitude Six
thorn Ec In = Thornstone|Gn Qu = Rising Forest
mirror Uc 1j = Quartz Wall|Kj Ec = Quake Mirror
magnet Qc Oc Gg = Lodestone|Va Tc = Reverse Pole
kraken Tc Xw = Tentacle Pit|Uw Ow Ec = Rock Kraken
saw Qc Ly = Tunnel Drill|By Tu = Ground Saw
wraith Ec 9z = Earth Spirit|Sz Qu = Gravebreaker
#phoenix
phoenix Ap 3p = Phoenix Rebirth|8p Tp = Firestorm
gravity Xp Op Gg = Star Wings|Gg 5p = Phoenix Rising
tiger Up Ap Ht = Twin Hunt|Kt Ap = Winged Tiger
solar Pp Os = Sunbird|1s 5p = Solar Dance
shark Ap Bf = Returning Firefin|Lf Xp = Osprey
fuse 5p Ix = Exploding Nest|Dx Ap 8p = Tail Feathers
maw Pp Hm = Feed the Flame|Hm 3p = Blood Rebirth
slime Fp Ap Jl = Spring Wings|Wl Jl Ap = Hatchling
voodoo Mp Xp 0v = Firebird Charm|4v Xp = Phoenix Revenge
hourglass Up Zr = Rebirth Dance|2r Pp = Second Dawn
dice Op Xp 6d = Lucky Wings|6d 5p = Scarlet Rain
thorn 8p In = Phoenix Seed|Wn In Tp = Falling Fireflower
mirror Up Op 1j = Feather Guard|Kj 9p = Twin Firebirds
magnet Xp Og = Flame Orbit|Gg Ap Vp = Wingspan
kraken Ap Fw Yw = Bird Snare|Nw 5p = Sea Rescue
saw Fp By = Feather Wheel|Ky Op = Phoenix Wheel
wraith 3p 9z = Ash Spirit|Sz Up = Spectral Wings
#gravity
gravity Gg 1g = Event Horizon|Og Gg Ea = Big Bang
tiger Gg Kt = Black Tiger Trap|Ht Kt 3g = Pack Bait
shark Og Hf = Orbiting Fin|Bf Gg = Abyssal Vortex
fuse Gg Dx = Dark Core|Ix 1g = Bullet Eater
maw Xg Hm = Star Feast|Um Gg = Void Stomach
slime Gg Jl = Elastic Well|Fl Og = Soft Satellite
voodoo Gg 0v = Thread of Fate|Mv 3g = Mass Grave
hourglass Og 2r = Time Warp|Zr Gg = Past Singularity
dice 1g 6d = Orbit of Fate|6d Ga = Supernova Die
thorn Gg In Wn = Bottomless Garden|In Og = Thorn Planet
mirror Og 1j = Void Shield|Uj Vj Gg = Behind the Glass
magnet Gg 1g Va = Polar Decay|Xa 1g = Null Point
kraken Yg Gg Ow = Deep Whirlpool|Xw Nw Gg = Ocean Trench
saw Gg Oy 8y = Jagged Star|By Og = Accretion Disk
wraith 1g Gg Sz = Abyss Keeper|9z Xg = Twin Hellgates
#tiger
tiger Ht St = Hungry Tiger|Kt 8t = Tiger Pack
rocket Ht Lk = Through the Flames|Vk Yt = Chasing Claws
solar Kt Ps = Dawn Claws|1s Ht = White Tiger Guard
shark St Kt Hf = Alpha Hunt|Bf Ht Kt = Claw Trap
fuse Ht Dx = Hunter Bomb|7x St = Mine Guard
maw Kt Hm = Tiger’s Mouth|Mm Ct Yt = Blood Pack
slime Ht Il = Sticky Tracks|Jl Kt = Tiger Leap
voodoo St 0v = Cursed Claws|4v Ht = Tiger Charm
hourglass Kt 2r = Tiger Turn|Zr St = Pounce Again
dice Ht 6d = Deadly Gamble|6d Xt = Six Tigers
thorn St In = Thorn Claws|7n Cn Ht = Ambush
mirror Kt Ht 1j = Glass Claws|Vj Ht = Tiger Double
magnet Ht Va = Pole Breaker|Og Kt = Magnetic Claws
saw St By = Steel Claw Return|Ly By Ht = Blade Chase
wraith Ht 9z = Twin Tiger Souls|Xz St = Possessed Tiger
#rocket
rocket Lk Dx = Penetrating Blast|Uk 5x = Focused Barrage
solar Bk Ps = Solar Engine|Os Lk = Sun Cannon
shark Lk Of = Spiral Torpedo|Yf Tk = Echo Torpedo
fuse Fk Ix = Cluster Mines|Mx Lk = Homing Rocket
maw Lk Tk Hm = Chasing Jaws|Um Bk = Man-Eater Cannon
slime Vk Wl = Split Glue Shot|Jl Lk = Slime Launcher
voodoo Lk 0v = Flying Puppet|Mv Lk 5k = Tracker Round
hourglass Bk 2r = Return Fire|Zr Vk = Time Cannon
dice Fk 6d = Roulette Chamber|6d Lk = Sixfold Pierce
thorn Lk In Qn = Seed Rocket|7n Fk = Spear Launcher
mirror Vk 1j = Interceptor|Kj Bk = Through the Mirror
magnet Uk Lk Ga = Polar Cannon|Gg Ea Lk = Railgun
kraken Lk Yw = Harpoon|Uw Gw Vk = Jet Tentacles
saw Fk Ky Ly = Rocket Drill|Oy Bk = Revolver
wraith Lk 9z = Shadow Round|Sz Fk = Spirit Cannon
#solar
solar 1s Ps = Dawn Fortress|Os Ps 5s = Heavenly Light
shark Ps Yf = Hunter’s Beacon|Of Lf Es = Sunrise at Sea
fuse Os Dx = Corona Burst|Ix Ps = Rescue Mine
maw Es Hm = Blood Sunset|Hm 1s = Light Eater
slime Ps Jl = Sun Seeds|Wl Jl Os = Sun Pool
voodoo Ms Ps 0v = New Day Charm|4v Ps = Prayer
hourglass Os Zr = Sundial|2r Es = Dawn Rewind
thorn Ps In = Sow the Sun|Wn Os 5s = Sunflower
mirror Os Ps 1j = Solar Lens|Kj Fs = Light Scatter
magnet Ps Va = Solar Wind|Og Va 1s = Eclipse Belt
kraken Es Xw = Ocean Floor|Nw Os = Coral Ring
saw Os By Ly = Sun Slice|By Ky Ps = Healing Disk
wraith Ps 9z = Sunset Shadow|3z Es = Last Rites
#shark
shark Bf Hf = Hunting Fin|Lf 8f = Feeding Frenzy
fuse Yf Dx = Homing Torpedo|Ix Bf = Minesweeper
slime Lf Wl = Slime Sea|Jl Hf = Leaping Bite
voodoo Hf 0v = Shark Curse|Mv Bf = Puppet Bait
hourglass Of Lf 2r = Reverse Tide|Zr Lf = Waves of the Past
dice Yf 6d = Shark Bet|6d Of = Sunken Casino
thorn Bf In = Thorn Fin|7n Yf = Coral Reef
mirror Lf 1j = Breakwater|Vj Uj Bf = Mirror Shark
magnet Hf Lf Va = Polar Jaws|Gg Yf = Magnet Fishing
kraken Of Xw = Deep Sea Net|Gw Ow Lf = Guiding Arms
saw Lf Hy Oy = Sawfin|By Yf = Gliding Sawfish
wraith Yf 9z = Twin Sea Demons|Xz Sz Hf = Soul Hunter
#fuse
fuse Dx 3x = Chain Reaction|7x Ix 5x = Hidden Battery
maw Ix Dx Hm = Rigged Bait|Mm Dx = Delayed Bite
voodoo Mx Ix 0v = Twin Bombs|4v Ix = Doll Mine
hourglass Dx 2r = Reverse Blast|Zr Ix = Old Fuse
dice Ix 6d = Lucky Mine|6d Dx = Gambler’s Fuse
thorn 7x Ix Qn = Thorn Fuse|Gn In 3x = Parasite Seed
mirror Dx 1j = Blast Glass|Uj Vj Fx = Fragment Grenade
magnet Ix Va Gg = Gravity Mine|Va Ia Dx = Magnetic Pulse
kraken Fx Yw = Blast Fishing|Xw Nw Dx = Cling Mine
saw Dx By = Gyro Cannon|Ly Ix = Mine Saw
wraith Ix 9z = Devil’s Trap|Sz 3x = Spirit Burst
#maw
maw Um Sm Hm = Double Hell|Hm Um 3m = Blood Feast
slime Hm Jl = Slime Spit|Wl Um = Sticky Jaws
voodoo Hm Mm 0v = Puppet Fangs|Mv Hm 3m = Blood Curse
hourglass Mm Hm 2r = Chew the Past|Zr Hm = Ancient Hunger
dice Hm Um 6d = Blood Bet|6d Um = Six Jaws
thorn Um In = Root Teeth|Gn Wn Hm = Devouring Bloom
mirror Mm 1j = Blood Mirror|Vj Uj Hm = Reflective Fangs
magnet Hm Ga = Repulsion Bite|Gg Um = Closing Jaws
kraken Hm Yw = Bait Tongue|Xw Gw Um = Sea Monster Maw
saw Um Hm Ly = Drill Teeth|Oy Ky Hm = Meat Grinder
wraith Mm Hm 9z = Twin Soul Feast|3z Hm = Soul Hunger
#slime
slime Jl 8l = Slime Split|Wl Bu = Bounce Pad
voodoo Jl 0v = Soul Glue|4v Wl = Sticky Doll
hourglass Wl 2r = Time Sludge|Zr Jl = Upstream Bounce
dice Jl 6d = Jelly Roll|6d Il = Sticky Die
thorn Wl In Qn = Mud Blossom|In Jl = Bouncing Seeds
mirror Jl 1j = Bubble Shield|Kj Wl = Mirror Lake
magnet Il Va = Split Glue Trap|Va Jl = Magnetic Bounce
kraken Fl Jl Ow = Giant Jellyfish|Yw Wl = Tentacle Marsh
saw Jl By Ly = Slime Saw|Ky Il = Sticky Teeth
wraith Wl Sz = Mud Shadow|9z Jl = Rubber Soul
#voodoo
voodoo 0v Mv = Twin Funeral|4v 3v = Generational Curse
hourglass Mv Xv 2r = Windup Puppet|Zr 0v = Time Stitch
dice 0v 6d = Shared Misfortune|6d 4v = Lucky Charm
mirror Mv Xv 1j = Karma|Vj 0v = Shared Fate
magnet 4v Va = Torn Strings|Og 0v = Attraction
kraken 0v Yw = Distant Summons|Xw 4v = Eight-Armed Puppet
saw Mv Ky = Cut the Strings|By 0v = Stitch the Wound
wraith 4v 9z = Demon Effigy|Xz 0v = Kindred Souls
#hourglass
hourglass 2r Zr = Endless Loop|9r 4q = Borrowed Time
dice Zr 6d = Reroll Destiny|6d 2r = Six Sands
thorn 2r In = Waiting Thorns|7n Zr = Spring Returns
mirror Zr 1j = Looking Back|Uj 2r = Time Mirrors
magnet 2r Va = Flying Clock Hands|Og Va Zr = Reverse Orbit
kraken Zr Yw = Salvaged Days|Xw Ow 2r = Sand Vortex
saw 2r By = Reverse Saw|Ky Zr = Sever Time
#dice
dice 6d Id 4q = Double Roll|Id Jd 6d = Final Bet
thorn 6d Qn = Sixfold Garden|In Wn 6d = Fortune Flower
mirror 6d 1j = Lucky Mirror|Kj 6d = Sixfold Symmetry
magnet 6d Va = Opposite Faces|Gg 6d = Gather Fortune
kraken 6d Nw Xw = Six-Hand Roll|Yw Nw 6d = Reel in Luck
saw 6d By Oy = Roulette|Ly 6d = Blades of Fate
wraith 6d 9z = Devil’s Game|3z 6d = Soul Gamble
#thorn
thorn In Qn = Spike Forest|7n In 8n = Full Bloom
mirror Qn 1j = Crystal Thorns|Vj Kj In = Sprouting Mirror
magnet In Wn Va = Split Seeds|Gg Va Qn = Core Spike
kraken 7n Xw = Sea Vines|Yw In = Sunken Garden
saw Wn Ly = Lawnmower|By Qn = Saw Trail
wraith In Qn 9z = Wild Garden|Sz 7n = Ghost Vine
#mirror
mirror 1j Kj = Thousand Mirrors|Vj 9j = Mirror Worlds
magnet 1j Gg Va = Magnetic Deflection|Gg Vj Uj = Closing Mirrors
kraken Kj Vj Xw = Through the Glass|Nw Ow 1j = Sea Shield
saw Vj Ky By = Glass Disk|Oy By 1j = Spinning Shield
wraith 1j 9z = Ghost Trap|Xz Kj = Ghost Reflection
#magnet
magnet 1g Xa Va = Split Core|Xa Va Og = Crossing Poles
kraken Va Gg Yw = Polar Tentacles|Gw Xa = Vortex Ejection
wraith Og 9z = Orbiting Souls|3z Ga = Magnetic Shadow
#kraken
kraken Xw Gw Ow = Kraken Coil|Nw Tu = Crashing Surf
saw Yw By = Spinning Saw Arms|Ky By Ow = Ocean Grinder
wraith Gw Sz = Sea Possession|9z Nw = Spirit Net
#saw
saw By Ky Oy = Steel Rebirth|Ky Ly 8y = Blade Fan
wraith Ly Ky 9z = Crossworld Saw|Sz Xz By = Shadow Disc
#wraith
wraith 9z Sz = Ghost Mob|4z Sz 3z = River of Souls
`;
