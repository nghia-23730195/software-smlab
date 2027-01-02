import { LibraryModal } from '../components/LibraryModal';
import { ModuleFace } from '../components/ModuleFace';
import { partPreview } from '../components/partPreview';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { getBoardById } from '../boards';
import { SchematicSvg } from '../components/WiringPanel';
import { LESSONS, buildLesson, toWorkspaceState } from '../docs';
import { SAMPLE_PROJECTS } from '../projects/samples';
import { extractWiringConnections } from '../wiring/extractConnections';
import { getWokwiBoardTag, mapModuleToWokwiTag } from '../wokwi/partMapper';
import { getWokwiGeometry } from '../wokwi/wokwiGeometry';

it('renders every connected module and its pins in the sample and lesson diagrams, synchronized with Wokwi visuals', () => {
  const board = getBoardById('esp32-devkit');
  expect(partPreview(getWokwiBoardTag(board))).toBeTruthy();
  expect(partPreview('wokwi-hc-sr04')).toBeTruthy();
  expect(partPreview('wokwi-buzzer')).toContain('data:image/svg+xml;base64,');
  expect(getWokwiGeometry('wokwi-hc-sr04').pins.map((p) => p.name)).toEqual(['VCC', 'TRIG', 'ECHO', 'GND']);

  const states = [
    ...SAMPLE_PROJECTS.map(sample => sample.buildWorkspaceState(board)),
    ...LESSONS.map(lesson => toWorkspaceState(buildLesson(lesson, board, 'vi'))),
  ];
  for (const state of states) {
    const modules = extractWiringConnections(state, board, 'vi').filter(m => m.id !== 'builtin_led');
    const signalOwners = new Map<string, string>();
    for (const module of extractWiringConnections(state, board, 'vi')) {
      for (const wire of module.wires.filter(w => w.role === 'signal')) {
        const gpio = wire.mcuPin.split(' (')[0];
        expect(signalOwners.get(gpio), [module.title, wire.modulePin, gpio].join(' / ')).toBeUndefined();
        signalOwners.set(gpio, module.title);
      }
    }
    const svg = renderToStaticMarkup(createElement(SchematicSvg, { board, modules, hoveredId: null, onHover: () => {} }));
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(doc.querySelector('parsererror')).toBeNull();
    const titles = [...doc.querySelectorAll('title')].map(node => node.textContent);
    const imageHrefs = [...doc.querySelectorAll('image')].map(node => node.getAttribute('href'));
    for (const module of modules) {
      if (!module.illustration) {
        expect(renderToStaticMarkup(createElement(ModuleFace, { module })), module.blockType).toContain('<');
      }
      const mapped = mapModuleToWokwiTag(module);
      if (!mapped.isCustomBreakout) {
        expect(imageHrefs, `${module.id} -> ${mapped.tag}`).toContain(partPreview(mapped.tag));
      }
      expect(titles).toContain(module.title);
      for (const pin of module.wires) expect(doc.documentElement.textContent).toContain(pin.mcuPin);
    }
  }

  const modalHtml = renderToStaticMarkup(
    createElement(LibraryModal, {
      language: 'vi',
      board,
      onInsertBlock: () => {},
      onLoad: () => {},
      onAppend: () => {},
      onClose: () => {},
    }),
  );
  expect(modalHtml).toContain('role="dialog"');
  expect(modalHtml).toContain('Thư viện STEM');
}, 15000);
