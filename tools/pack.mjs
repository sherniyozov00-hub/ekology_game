// CC0 modellarni bitta public/models.glb ga yig'adi: node tools/pack.mjs <agribusiness/models> <nature/models>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, mergeDocuments, prune, unpartition } from '@gltf-transform/functions';
const [agri, nature] = process.argv.slice(2);
const list = [
  [agri, 'tractor_with_planter tractor_with_disc_harrow tractor_with_round_baler farmhouse_with_veranda grain_warehouse machinery_shed_workshop farm_sign rural_water_tower windmill_water_pump greenhouse nelore_cattle_herd chicken_coop center_pivot_irrigation hose_reel_irrigator water_wheel_mill farm_fuel_station rural_solar_power_plant apiary_beehives rural_school roadside_shop'],
  [nature, 'rock rock_large rock_snowy barn small_farmhouse small_farmhouse_blue mountain_cabin concrete_bridge tunnel_portal wire_fence wooden_utility_pole grain_silos_pair pond_with_pier wooden_bridge reeds water_tank_tower weathered_barn stone_shelter'],
];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
let doc;
for (const [dir, names] of list) for (const n of names.split(' ')) {
  const d = await io.read(`${dir}/${n}.glb`);
  if (!doc) doc = d; else mergeDocuments(doc, d);
}
const root = doc.getRoot(), [main, ...rest] = root.listScenes();
for (const s of rest) { for (const c of s.listChildren()) main.addChild(c); s.dispose(); }
main.setName('sahna'); root.setDefaultScene(main);
await doc.transform(dedup(), prune(), unpartition());
await io.write('public/models.glb', doc);
console.log(main.listChildren().map(n => n.getName()).join(' '), root.listTextures().length, 'textures');
