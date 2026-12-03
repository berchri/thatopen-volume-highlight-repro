import * as THREE from 'three';
import * as OBC from '@thatopen/components';
import * as OBCF from '@thatopen/components-front';

const container = document.getElementById('container') as HTMLDivElement;

const components = new OBC.Components();
const world = components.get(OBC.Worlds).create<OBC.SimpleScene, OBC.SimpleCamera, OBCF.RendererWith2D>();
world.scene = new OBC.SimpleScene(components);
world.scene.setup();
world.scene.three.background = new THREE.Color('#e0e0e0');
world.renderer = new OBCF.RendererWith2D(components, container);
world.camera = new OBC.SimpleCamera(components);
await world.camera.controls.setLookAt(68, 23, -8.5, 21.5, -5.5, 23);
components.init();

const fragments = components.get(OBC.FragmentsManager);
fragments.init(await OBC.FragmentsManager.getWorker());
world.camera.controls.addEventListener('update', () => fragments.core.update());
fragments.list.onItemSet.add(({ value: model }) => {
  model.useCamera(world.camera.three);
  world.scene.three.add(model.object);
});

const file = await fetch('https://thatopen.github.io/engine_components/resources/frags/school_arq.frag');
const model = await fragments.core.load(await file.arrayBuffer(), { modelId: 'school' });

// Show only the columns.
const columns = new Set(Object.values(await model.getItemsOfCategories([/^IFCCOLUMN$/])).flat());
const others = (await model.getLocalIds()).filter(id => !columns.has(id));
await model.setVisible(others, false);
await fragments.core.update(true);

const measurer = components.get(OBCF.VolumeMeasurement);
measurer.world = world;
measurer.color = new THREE.Color('#494cb6');
measurer.enabled = true;

container.addEventListener('dblclick', () => measurer.create());
