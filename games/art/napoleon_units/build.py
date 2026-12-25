#!/usr/bin/env python3
"""產生 prompts.json（拿破崙戰爭士兵姿勢圖）。改畫風或兵種只改這裡，再執行一次。"""
import json, os
D = os.path.dirname(os.path.abspath(__file__))
STYLE = ("Hand-drawn cel-shaded game illustration with crisp dark ink contour lines and warm cel shading, matching the attached reference only in line work and colouring. "
         "Side view facing RIGHT, whole subject visible, centred, lowest point close to the bottom edge, small empty margin on every side. "
         "Plain pure white background, no ground, no shadow, no scenery, no other people, no text, no letters, no flags, no national emblem, no signature, no watermark. Square 1024x1024. "
         "Original design, not copied from any existing game, comic or film. Realistic adult proportions, dignified, not a caricature.")
RED = "Everything is in neutral greys, off-white, black, leather brown and brass; the ONLY red in the picture is {red}, painted in one flat pure bright red (#FF0000)."
UNITS = {
    'inf': ('戰列步兵', "European line infantryman of about 1805-1815 with clearly European facial features: grey-white tailcoat with short standing collar, white crossbelts, off-white breeches, black gaiters, black felt shako with a brass plate without any emblem, brown leather knapsack, long flintlock musket with a fixed bayonet",
            'the short plume on the shako together with a broad sash around the waist',
            {'idle': 'marching upright with the musket on his shoulder', 'attack': 'standing and firing the levelled musket to the right, a small puff of smoke at the muzzle', 'fall': 'lying on the ground on his side, eyes closed, the musket beside him, no blood'}),
    'cav': ('騎兵', "European cavalryman of about 1805-1815 with clearly European facial features, mounted on a brown horse: grey tailcoat, white crossbelt, off-white breeches, tall black riding boots, brass helmet with a black horsehair crest, straight sabre",
            'the saddle cloth under the rider',
            {'idle': 'the horse walking to the right, the rider upright with the sabre resting on his shoulder', 'attack': 'the horse at full gallop to the right, the rider leaning forward with the sabre pointed ahead', 'fall': 'the rider falling from the rearing horse, sabre slipping from his hand, no blood'}),
    'art': ('砲兵', "Napoleonic field gun of about 1805-1815: smooth bronze muzzle-loading barrel on a wooden carriage with two large spoked wheels and a single trail, no gun shield, no modern parts, served by one European gunner with clearly European facial features in a dark grey tailcoat, white crossbelt and black shako",
            'the plume on the gunner\'s shako together with a broad sash around his waist',
            {'idle': 'the gunner standing behind the gun holding a long wooden rammer', 'attack': 'the gun firing to the right with a flash and white smoke at the muzzle, the gunner leaning back with a linstock in his hand', 'fall': 'the gun tilted with one broken wheel, the gunner sitting on the ground beside it with his head bowed, no blood'}),
    'guard': ('近衛軍', "veteran European guard grenadier of about 1805-1815 with clearly European facial features and a full moustache: dark charcoal long-tailed coat, white waistcoat and crossbelts, white breeches, long black gaiters, very tall black bearskin cap, long flintlock musket with a fixed bayonet",
              'the tall plume on the side of the bearskin cap together with the fringed epaulettes',
              {'idle': 'marching upright with the musket on his shoulder', 'attack': 'charging to the right with the bayonet levelled', 'fall': 'kneeling on the ground, leaning on the musket, the cap fallen beside him, no blood'}),
    'navy': ('風帆戰艦', "wooden three-masted ship of the line of about 1805 with two rows of open gun ports, black and ochre hull bands, off-white square sails, bowsprit, no steam engine, no funnel, no crew visible in detail",
             'the long narrow pennant at the main mast together with a horizontal band along the hull',
             {'idle': 'under full sail heading to the right', 'attack': 'firing a broadside with white smoke along the gun ports, still heading to the right', 'fall': 'dismasted and listing, sails hanging torn, heading to the right, no fire, no people in the water'}),
}
rows = []
for k, (zh, look, red, poses) in UNITS.items():
    for p, act in poses.items():
        same = '' if p == 'idle' else 'Same subject, same clothing and equipment, same size and same position as in the attached idle picture. '
        rows.append({'status': 'todo', 'unit': k, 'name_zh': zh, 'pose': p, 'file': f'{k}_{p}.png',
                     'reference': 'europe/core/sprites/inf_idle.png' if p == 'idle' else f'games/art/napoleon_units/inbox/{k}_idle.png',
                     'prompt': f"{same}A {look}. Pose: {act}. {RED.format(red=red)} {STYLE}"})
json.dump({'aspect_ratio': '1:1', 'images': rows}, open(os.path.join(D, 'prompts.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(rows), '張')
