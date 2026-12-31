// Path survey v3: map drawing rules and the injected map script, on a mock map.
import vm from 'node:vm'
import { register } from 'node:module'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { edge, FIXTURE_BUILDINGS, indoor, lvl, memoryStorage, node } from './v3-helpers.mjs'

register('../ask/ts-hooks.mjs', import.meta.url)
process.removeAllListeners('warning')
const M = await import('../../src/screens/pathSurveyV3/mapState.ts')
const { SETUP_JS } = await import('../../src/screens/pathSurveyV3/mapBridge.ts')
const B = await import('../../src/utils/pathSurveyV3/buildings.ts')

const index = B.buildBuildingIndex(FIXTURE_BUILDINGS)
const R = 'hongik_r'
const K = 'hongik_k'
const store = (nodes, edges = []) => ({ version: 3, nodes, edges, nextNode: 99, nextEdge: 99, updatedAt: 1 })
const draw = (s, extra = {}) =>
  M.buildRenderState(s, { index, filter: M.NO_FILTER, mode: 'add', selected: null, pending: null, selectedEdge: null, ...extra })

test('shape follows type', () => {
  const { nodes } = draw(store([node('n1'), indoor('n2', [lvl(R, 1)], { type: 'entrance' }), indoor('n3', [lvl(R, 1), lvl(R, 2)], { type: 'elevator' }), indoor('n4', [lvl(R, 1), lvl(R, 2)], { type: 'stairs' })]))
  assert.deepEqual(nodes.map((n) => n.shape), ['circle', 'square', 'diamond', 'triangle'])
})

test('color follows location: outdoor fixed, indoor by building and stable by list order', () => {
  const { nodes } = draw(store([node('n1'), indoor('n2', [lvl(R, 1)]), indoor('n3', [lvl(R, 5)]), indoor('n4', [lvl(K, 1)]), indoor('n5', [lvl('nope', 1)]), indoor('n6', [])]))
  assert.equal(nodes[0].fill, M.OUTDOOR_COLOR)
  assert.equal(nodes[1].fill, nodes[2].fill)
  assert.equal(nodes[1].fill, M.BUILDING_COLORS[0])
  assert.equal(nodes[3].fill, M.BUILDING_COLORS[1])
  assert.equal(nodes[4].fill, M.NEUTRAL_COLOR)
  assert.equal(nodes[5].fill, M.NEUTRAL_COLOR)
  assert.equal(nodes[1].letter, 'R')
})

test('colors cycle after twelve buildings and differ from the fixed colors', () => {
  const many = B.buildBuildingIndex(Array.from({ length: 14 }, (_, i) => ({ id: i, code: `b${i}`, name: `b${i}`, lat: 1, lng: 1 })))
  assert.equal(M.buildingColor(many, 'b12'), M.buildingColor(many, 'b0'))
  assert.notEqual(M.buildingColor(many, 'b11'), M.buildingColor(many, 'b0'))
  assert.equal(new Set(M.BUILDING_COLORS).size, 12)
  for (const fixed of [M.OUTDOOR_COLOR, M.NEUTRAL_COLOR, M.NEUTRAL_EDGE_COLOR, M.STAIRS_COLOR]) assert.ok(!M.BUILDING_COLORS.includes(fixed))
})

test('multi building node has a neutral ring and letters, multi floor node has a floor range badge', () => {
  const { nodes } = draw(store([indoor('n1', [lvl(R, 1), lvl(K, 1)]), indoor('n2', [lvl(R, -1), lvl(R, 1), lvl(R, 3)]), indoor('n3', [lvl(R, 2)]), indoor('n4', [lvl(R, 0), lvl(R, 1.5)])]))
  assert.equal(nodes[0].ring, M.NEUTRAL_COLOR)
  assert.equal(nodes[0].badge, 'R/K')
  assert.equal(nodes[0].letter, '')
  assert.equal(nodes[1].badge, 'B1-3')
  assert.equal(nodes[1].ring, '#FFFFFF')
  assert.equal(nodes[2].badge, '')
  assert.equal(nodes[3].badge, 'L-1.5')
})

test('edge color: outdoor, indoor building, neutral for entrances and links between buildings, stairs stay the same', () => {
  const a = node('n1')
  const b = node('n2')
  const door = indoor('n3', [lvl(R, 1)], { type: 'entrance' })
  const r1 = indoor('n4', [lvl(R, 1)])
  const r2 = indoor('n5', [lvl(R, 1)])
  const k1 = indoor('n6', [lvl(K, 1)])
  const { edges } = draw(store([a, b, door, r1, r2, k1], [
    edge('e1', 'n1', 'n2'),
    edge('e2', 'n1', 'n3'),
    edge('e3', 'n3', 'n4'),
    edge('e4', 'n4', 'n5'),
    edge('e5', 'n4', 'n6'),
    edge('e6', 'n1', 'n2', { kind: 'stairs' }),
    edge('e7', 'n4', 'n5', { kind: 'stairs' }),
  ]))
  assert.deepEqual(edges.slice(0, 5).map((e) => e.color), [M.OUTDOOR_COLOR, M.NEUTRAL_EDGE_COLOR, M.BUILDING_COLORS[0], M.BUILDING_COLORS[0], M.NEUTRAL_EDGE_COLOR])
  assert.deepEqual(edges.map((e) => e.dashed), [false, true, false, false, true, false, false])
  assert.equal(edges[5].color, M.STAIRS_COLOR)
  assert.equal(edges[6].color, M.STAIRS_COLOR)
  assert.equal(edges[5].stairs, true)
})

/** Which points could be dragged if they were the selected one. */
const canDrag = (s, extra = {}) => s.nodes.map((n, i) => draw(s, { ...extra, selected: n.id }).nodes[i].draggable)

test('floor filter: matching and outdoor points are strong, others dim and cannot be pressed', () => {
  const s = store([node('n1'), indoor('n2', [lvl(R, 1), lvl(R, 2)]), indoor('n3', [lvl(R, 3)]), indoor('n4', [lvl(K, 1)])], [edge('e1', 'n1', 'n2'), edge('e2', 'n2', 'n3')])
  const byFloor = { selections: [{ building: R, floor: 2 }] }
  const floor = draw(s, { filter: byFloor })
  assert.deepEqual(floor.nodes.map((n) => n.dim), [false, false, true, true])
  assert.deepEqual(floor.nodes.map((n) => n.clickable), [true, true, false, false])
  assert.deepEqual(canDrag(s, { filter: byFloor }), [true, true, false, false])
  assert.deepEqual(floor.edges.map((e) => e.clickable), [true, false])
  assert.deepEqual(floor.edges.map((e) => e.snap), [true, false])
  assert.ok(floor.edges[1].opacity < floor.edges[0].opacity)
  const building = draw(s, { filter: { selections: [{ building: R, floor: null }] } })
  assert.deepEqual(building.nodes.map((n) => n.dim), [false, false, false, true])
  const off = draw(s)
  assert.ok(off.nodes.every((n) => n.clickable && !n.dim))
  assert.ok(off.edges.every((e) => e.clickable && e.snap))
})

test('multiple buildings use their own floors and keep connecting edges editable', () => {
  const s = store([
    node('n1'),
    indoor('n2', [lvl(R, 0)]),
    indoor('n3', [lvl(R, 1.5)]),
    indoor('n4', [lvl(K, -1)]),
    indoor('n5', [lvl(K, 0)]),
    indoor('n6', [lvl(R, 2), lvl(K, -1)]),
    indoor('n7', [lvl('hongik_m', -1)]),
    indoor('n8', []),
  ], [edge('e1', 'n2', 'n4'), edge('e2', 'n4', 'n5'), edge('e3', 'n1', 'n6')])
  const filter = { selections: [{ building: R, floor: 0 }, { building: K, floor: -1 }] }
  const drawn = draw(s, { filter, mode: 'add' })
  assert.deepEqual(drawn.nodes.map((n) => n.dim), [false, false, true, false, true, false, true, true])
  assert.deepEqual(drawn.nodes.map((n) => n.clickable), [true, true, false, true, false, true, false, false])
  assert.deepEqual(canDrag(s, { filter }), [true, true, false, true, false, true, false, false])
  assert.deepEqual(drawn.nodes.map((n) => n.num), ['', '2', '', '4', '', '6', '', ''])
  assert.deepEqual(drawn.edges.map((e) => e.clickable), [true, false, true])
  assert.deepEqual(drawn.edges.map((e) => e.snap), [true, false, true])
  assert.deepEqual(drawn.edges.map((e) => e.opacity), [0.9, 0.18, 0.9])

  const mixed = draw(s, { filter: { selections: [{ building: R, floor: null }, { building: K, floor: -1 }] } })
  assert.deepEqual(mixed.nodes.map((n) => n.dim), [false, false, false, false, true, false, true, true])
  const halfFloor = draw(s, { filter: { selections: [{ building: R, floor: 1.5 }] } })
  assert.deepEqual(halfFloor.nodes.map((n) => n.dim), [false, true, false, true, true, true, true, true])

  const all = draw(s, { filter: M.NO_FILTER, mode: 'add' })
  assert.ok(all.nodes.every((n) => !n.dim && n.clickable))
  assert.ok(canDrag(s).every(Boolean))
  assert.ok(all.edges.every((e) => e.clickable && e.snap && e.opacity === 0.9))
})

test('a catalog building without survey points can be filtered', () => {
  const catalogOnly = 'hongik_catalog_only'
  const fullIndex = B.buildBuildingIndex([...FIXTURE_BUILDINGS, { code: catalogOnly, name: '새 건물', lat: 1, lng: 1 }])
  const s = store([node('n1'), indoor('n2', [lvl(R, 1)])])
  const filter = { selections: [{ building: catalogOnly, floor: null }] }
  assert.deepEqual(draw(s, { index: fullIndex, filter }).nodes.map((n) => n.dim), [false, true])
  assert.deepEqual(draw(store([]), { index: fullIndex, filter }), { nodes: [], edges: [] })
})

test('only the filter on (default) locks dim points and edges, off keeps them dim but pressable, draggable and snapping', () => {
  const s = store([node('n1'), indoor('n2', [lvl(R, 2)]), indoor('n3', [lvl(R, 3)]), indoor('n4', [lvl(K, 1)])], [edge('e1', 'n1', 'n2'), edge('e2', 'n2', 'n3'), edge('e3', 'n1', 'n4')])
  const filter = { selections: [{ building: R, floor: 2 }] }
  const on = draw(s, { filter, mode: 'add' })
  assert.deepEqual(on, draw(s, { filter, mode: 'add', onlyFilter: true }), 'on is the default')
  assert.deepEqual(on.nodes.map((n) => n.dim), [false, false, true, true])
  assert.deepEqual(on.nodes.map((n) => n.clickable), [true, true, false, false])
  assert.deepEqual(canDrag(s, { filter }), [true, true, false, false])
  assert.deepEqual(on.edges.map((e) => [e.clickable, e.snap]), [[true, true], [false, false], [false, false]])

  const off = draw(s, { filter, mode: 'add', onlyFilter: false })
  assert.deepEqual(off.nodes.map((n) => n.dim), [false, false, true, true], 'still drawn dim')
  assert.ok(off.nodes.every((n) => n.clickable))
  assert.ok(canDrag(s, { filter, onlyFilter: false }).every(Boolean))
  assert.ok(off.edges.every((e) => e.clickable && e.snap))
  assert.deepEqual(off.edges.map((e) => e.opacity), on.edges.map((e) => e.opacity))
  assert.ok(off.nodes.every((n) => !n.draggable), 'only the selected point drags')
})

test('editable rules: outdoor always, edges need both ends, multi building filter keeps the link between them', () => {
  const out = node('n1')
  const r0 = indoor('n2', [lvl(R, 0)])
  const k1 = indoor('n3', [lvl(K, -1)])
  const r5 = indoor('n4', [lvl(R, 5)])
  const filter = { selections: [{ building: R, floor: 0 }, { building: K, floor: -1 }] }
  assert.equal(M.isNodeEditable(out, filter, true), true)
  assert.equal(M.isNodeEditable(r5, filter, true), false)
  assert.equal(M.isNodeEditable(r5, filter, false), true)
  assert.equal(M.isNodeEditable(r5, M.NO_FILTER, true), true, 'no filter, nothing locked')
  assert.equal(M.isEdgeEditable(r0, k1, filter, true), true, 'the edge between the two chosen buildings')
  assert.equal(M.isEdgeEditable(out, r0, filter, true), true)
  assert.equal(M.isEdgeEditable(r0, r5, filter, true), false)
  assert.equal(M.isEdgeEditable(r0, r5, filter, false), true)

  const s = store([out, r0, k1, r5], [edge('e1', 'n2', 'n3'), edge('e2', 'n2', 'n4'), edge('e3', 'n9', 'n2')])
  assert.deepEqual(M.editableNodeIds(s, ['n1', 'n2', 'n3', 'n4', 'n9'], filter, true), ['n1', 'n2', 'n3'])
  assert.deepEqual(M.editableNodeIds(s, ['n4', 'n9'], filter, false), ['n4'], 'unknown ids are dropped')
  assert.equal(M.canEditEdge(s, 'e1', filter, true), true)
  assert.equal(M.canEditEdge(s, 'e2', filter, true), false)
  assert.equal(M.canEditEdge(s, 'e3', filter, false), false, 'an edge with a missing end')
  assert.equal(M.canEditEdge(s, null, filter, false), false)
})

test('a filter change keeps only the selection that may still be edited', () => {
  const s = store([node('n1'), indoor('n2', [lvl(R, 1)]), indoor('n3', [lvl(R, 2)])], [edge('e1', 'n1', 'n2'), edge('e2', 'n2', 'n3')])
  const all = { selected: 'n3', selectedEdge: 'e2', pending: 'n2', multi: ['n1', 'n2', 'n3'] }
  const filter = { selections: [{ building: R, floor: 1 }] }
  assert.deepEqual(M.editableSelection(s, all, filter, true), { selected: null, selectedEdge: null, pending: 'n2', multi: ['n1', 'n2'] })
  assert.deepEqual(M.editableSelection(s, all, filter, false), all)
  assert.deepEqual(M.editableSelection(s, all, M.NO_FILTER, true), all)
  const edgeOnly = { selected: null, selectedEdge: 'e1', pending: null, multi: [] }
  assert.deepEqual(M.editableSelection(s, edgeOnly, filter, true), edgeOnly)
})

test('chain base point outside the filter stays readable and pressable with the box on, as before', () => {
  const s = store([indoor('n1', [lvl(R, 1)]), indoor('n2', [lvl(R, 2)])])
  const filter = { selections: [{ building: R, floor: 1 }] }
  const anchored = draw(s, { filter, anchor: 'n2' }).nodes[1]
  assert.equal(anchored.dim, false)
  assert.equal(anchored.clickable, true)
  assert.equal(anchored.draggable, false, 'not selected')
  const plain = draw(s, { filter }).nodes[1]
  assert.equal(plain.dim, true)
  assert.equal(plain.clickable, false)
})

test('show changes: marks added and changed points and edges, and never changes pressing, dragging, snap or dim', () => {
  const s = store([node('n1'), indoor('n2', [lvl(R, 1)]), indoor('n3', [lvl(R, 2)])], [edge('e1', 'n1', 'n2'), edge('e2', 'n2', 'n3')])
  const changes = { nodes: new Map([['n2', 'added'], ['n3', 'changed']]), edges: new Map([['e2', 'changed']]) }
  for (const extra of [{}, { filter: { selections: [{ building: R, floor: 1 }] } }, { filter: { selections: [{ building: R, floor: 1 }] }, onlyFilter: false }]) {
    const plain = draw(s, { mode: 'add', ...extra })
    const marked = draw(s, { mode: 'add', ...extra, changes })
    assert.deepEqual(marked.nodes.map((n) => n.change), ['', 'added', 'changed'])
    assert.deepEqual(marked.edges.map((e) => e.change), ['', 'changed'])
    const strip = (list) => list.map(({ change, ...rest }) => rest)
    assert.deepEqual(strip(marked.nodes), strip(plain.nodes), 'clickable, draggable, dim and the rest stay')
    assert.deepEqual(strip(marked.edges), strip(plain.edges))
  }
  assert.ok(draw(s).nodes.every((n) => n.change === ''), 'off: no marks')
  assert.ok(draw(s, { changes: null }).edges.every((e) => e.change === ''))
})

test('map script: show changes draws a halo around marked points and a band under marked edges', () => {
  const { window, markers, lines } = mockMap()
  const s = store([node('n1'), node('n2'), node('n3')], [edge('e1', 'n1', 'n2'), edge('e2', 'n2', 'n3')])
  const changes = { nodes: new Map([['n1', 'added'], ['n2', 'changed']]), edges: new Map([['e1', 'added'], ['e2', 'changed']]) }
  window.__surveyV3Render({ legacy: LEGACY, ...draw(s, { changes }) })
  const html = (id) => markers.find((m) => m.options.title === id).options.icon.content
  assert.match(html('n1'), /data-change="added"/)
  assert.match(html('n2'), /data-change="changed"/)
  assert.doesNotMatch(html('n3'), /data-change/)
  const bands = lines.filter((l) => l.options.zIndex === 290)
  assert.equal(bands.length, 2)
  assert.deepEqual(bands.map((l) => l.options.strokeColor), [M.CHANGE_ADDED_COLOR, M.CHANGE_CHANGED_COLOR])
  assert.deepEqual(bands.map((l) => l.options.strokeStyle), ['solid', 'shortdot'])
  assert.ok(bands.every((l) => l.options.clickable === false))
})

test('selected buildings are listed in server list order, unknown codes last, without changing the filter', () => {
  const filter = { selections: [{ building: 'old_code', floor: null }, { building: K, floor: 1 }, { building: R, floor: null }] }
  const listed = M.selectionsInListOrder(filter, index).map((s) => s.building)
  const expected = [R, K].sort((x, y) => index.byCode.get(x).order - index.byCode.get(y).order)
  assert.deepEqual(listed, [...expected, 'old_code'])
  assert.deepEqual(filter.selections.map((s) => s.building), ['old_code', K, R])
  assert.deepEqual(M.selectionsInListOrder(M.NO_FILTER, index), [])
})

test('selection and pending rings, only the selected point can drag, and none in the several points mode', () => {
  const s = store([node('n1'), node('n2'), node('n3')])
  const { nodes } = draw(s, { selected: 'n1', pending: 'n2' })
  assert.equal(nodes[0].ring, M.SELECTED_RING)
  assert.equal(nodes[1].ring, M.PENDING_RING)
  assert.deepEqual(nodes.map((n) => n.emphasized), [true, true, false])
  assert.deepEqual(nodes.map((n) => n.draggable), [true, false, false])
  assert.ok(canDrag(s, { mode: 'select' }).every((x) => !x))
})

test('edges with a missing end are not drawn and do not throw', () => {
  const { edges } = draw(store([node('n1')], [edge('e1', 'n1', 'gone'), edge('e2', 'n1', 'n1')]))
  assert.deepEqual(edges, [])
})

function mockMap() {
  const messages = []
  const markers = []
  const lines = []
  class LatLng {
    constructor(lat, lng) {
      this.latitude = lat
      this.longitude = lng
    }
    lat() {
      return this.latitude
    }
    lng() {
      return this.longitude
    }
  }
  class Overlay {
    constructor(options) {
      this.options = options
      this.listeners = {}
      this.position = options.position
      this.removed = false
    }
    setDraggable(value) {
      this.options.draggable = value
    }
    setPosition(value) {
      this.position = value
    }
    setMap(value) {
      if (value === null) this.removed = true
    }
    getPosition() {
      return this.position
    }
  }
  class Marker extends Overlay {
    constructor(options) {
      super(options)
      markers.push(this)
    }
  }
  class Polyline extends Overlay {
    constructor(options) {
      super(options)
      lines.push(this)
    }
  }
  const mapListeners = {}
  const map = {
    options: {},
    setOptions(o) {
      Object.assign(this.options, o)
    },
    getCenter() {
      return this.center
    },
    getProjection: () => ({
      fromCoordToOffset: (p) => ({ x: p.lng(), y: p.lat() }),
      fromOffsetToCoord: (p) => new LatLng(p.y, p.x),
    }),
    center: null,
    setCenter(c) {
      this.center = c
    },
  }
  const window = { ReactNativeWebView: { postMessage: (s) => messages.push(JSON.parse(s)) } }
  const naver = {
    maps: {
      LatLng,
      Marker,
      Polyline,
      Point: class {
        constructor(x, y) {
          this.x = x
          this.y = y
        }
      },
      Event: {
        addListener: (o, name, fn) => {
          if (o === map) mapListeners[name] = fn
          else o.listeners[name] = fn
          return {}
        },
        removeListener() {},
      },
    },
  }
  window.naver = naver
  vm.runInNewContext(SETUP_JS, { window, map, naver, Date, JSON, Object })
  return { messages, markers, lines, window, map, mapListeners, LatLng }
}

const live = (list) => list.filter((o) => !o.removed)
const LEGACY = { nodes: [], lines: [] }

test('map script: every shape is drawn as svg with the fill and ring from the state', () => {
  const { window, markers } = mockMap()
  const { nodes, edges } = draw(store([node('n1'), indoor('n2', [lvl(R, 1)], { type: 'entrance' }), indoor('n3', [lvl(R, 1), lvl(R, 2)], { type: 'elevator' }), indoor('n4', [lvl(R, 1), lvl(R, 2)], { type: 'stairs' })]))
  window.__surveyV3Render({ legacy: LEGACY, nodes, edges })
  const content = markers.map((m) => m.options.icon.content)
  assert.match(content[0], /data-shape="circle"[\s\S]*<circle/)
  assert.match(content[1], /data-shape="square"[\s\S]*<rect/)
  assert.match(content[2], /data-shape="diamond"[\s\S]*<polygon/)
  assert.match(content[3], /data-shape="triangle"[\s\S]*<polygon/)
  assert.ok(content[1].includes(M.BUILDING_COLORS[0]))
  assert.ok(content[0].includes(M.OUTDOOR_COLOR))
  assert.ok(content[2].includes('1-2'))
})

test('map script: stairs edge is a dark line with a white dash, other edges one line and a hit line', () => {
  const { window, lines } = mockMap()
  const { nodes, edges } = draw(store([node('n1'), node('n2'), node('n3')], [edge('e1', 'n1', 'n2'), edge('e2', 'n2', 'n3', { kind: 'stairs' })]))
  window.__surveyV3Render({ legacy: LEGACY, nodes, edges })
  const drawn = lines.filter((l) => !l.options.clickable)
  assert.equal(drawn.length, 3)
  assert.equal(drawn[0].options.strokeColor, M.OUTDOOR_COLOR)
  assert.equal(drawn[1].options.strokeColor, '#111827')
  assert.equal(drawn[2].options.strokeColor, '#fff')
  assert.equal(drawn[2].options.strokeStyle, 'shortdash')
  assert.equal(lines.filter((l) => l.options.clickable).length, 2)
})

test('map script: clicks post messages, a dim point has no click, and the map tap after a press is ignored', () => {
  const { window, markers, messages, mapListeners, LatLng } = mockMap()
  const s = store([node('n1'), indoor('n2', [lvl(R, 1)])])
  const { nodes, edges } = draw(s, { filter: { selections: [{ building: K, floor: 1 }] } })
  window.__surveyV3Render({ legacy: LEGACY, nodes, edges })
  assert.equal(markers[1].options.clickable, false)
  assert.equal(markers[1].listeners.click, undefined)
  assert.match(markers[1].options.icon.content, /pointer-events:none/)
  mapListeners.click({ coord: new LatLng(1, 2) })
  assert.deepEqual(messages, [{ type: 'tap', lat: 1, lng: 2, src: 'surveyV3' }])
  markers[0].listeners.click()
  mapListeners.click({ coord: new LatLng(3, 4) })
  assert.equal(messages.length, 2)
  assert.deepEqual(messages[1], { type: 'node', id: 'n1', src: 'surveyV3' })
})

test('map script: drag snaps only to snap edges and never to its own edges', () => {
  const run = (filter) => {
    const { window, markers, messages, LatLng } = mockMap()
    const nodes = [
      node('n1', { lat: 0, lng: 0 }),
      node('n2', { lat: 0, lng: 100 }),
      indoor('n3', [lvl(R, 1)], { lat: 0, lng: 0 }),
      indoor('n4', [lvl(R, 1)], { lat: 0, lng: 100 }),
      node('n5', { lat: 40, lng: 50 }),
    ]
    const drawn = draw(store(nodes, [edge('e1', 'n3', 'n4'), edge('e2', 'n1', 'n5')]), { mode: 'add', selected: 'n5', filter })
    window.__surveyV3Render({ legacy: LEGACY, ...drawn })
    const marker = markers.find((m) => m.options.title === 'n5')
    window.__surveyV3TouchMove(true)
    marker.listeners.dragstart()
    marker.position = new LatLng(5, 50)
    marker.listeners.dragend()
    return messages.find((m) => m.type === 'move')
  }
  assert.equal(run(M.NO_FILTER).edgeId, 'e1')
  assert.equal(run(M.NO_FILTER).lat, 0)
  // The indoor edge on another floor is dim: the point just moves.
  const filtered = run({ selections: [{ building: R, floor: 9 }] })
  assert.equal(filtered.edgeId, null)
  assert.equal(filtered.lat, 5)
})

test('map script: clicks pass the held keys, and an edge click passes the spot moved onto the line', () => {
  const { window, markers, lines, messages, LatLng } = mockMap()
  const nodes = [node('n1', { lat: 0, lng: 0 }), node('n2', { lat: 0, lng: 100 })]
  window.__surveyV3Render({ legacy: LEGACY, ...draw(store(nodes, [edge('e1', 'n1', 'n2')])) })
  const hitLine = lines.find((l) => l.listeners.click)
  hitLine.listeners.click({ coord: new LatLng(3, 40), domEvent: { shiftKey: true } })
  assert.deepEqual(messages.at(-1), { type: 'edge', id: 'e1', shift: true, ctrl: false, meta: false, lat: 0, lng: 40, src: 'surveyV3' })
  hitLine.listeners.click({ coord: new LatLng(0, 5), domEvent: { shiftKey: true } })
  assert.equal(messages.at(-1).lat, null, 'within 9px of an end point: no spot')
  assert.equal(messages.at(-1).lng, null)
  markers[1].listeners.click({ domEvent: { metaKey: true } })
  assert.deepEqual(messages.at(-1), { type: 'node', id: 'n2', shift: false, ctrl: false, meta: true, src: 'surveyV3' })
  markers[0].listeners.click({ domEvent: { ctrlKey: true } })
  assert.equal(messages.at(-1).ctrl, true)
})

test('map script: a click without an event object posts what it did before', () => {
  const { window, markers, lines, messages } = mockMap()
  window.__surveyV3Render({ legacy: LEGACY, ...draw(store([node('n1'), node('n2')], [edge('e1', 'n1', 'n2')])) })
  markers[0].listeners.click()
  assert.deepEqual(messages.at(-1), { type: 'node', id: 'n1', src: 'surveyV3' })
  lines.find((l) => l.listeners.click).listeners.click()
  assert.deepEqual(messages.at(-1), { type: 'edge', id: 'e1', src: 'surveyV3' })
  lines.find((l) => l.listeners.click).listeners.click({ coord: undefined })
  assert.deepEqual(messages.at(-1), { type: 'edge', id: 'e1', src: 'surveyV3' }, 'no spot and no keys')
})

test('map script: only changed objects are rebuilt, removed ones disappear', () => {
  const { window, markers } = mockMap()
  const s = store([node('n1'), node('n2')])
  window.__surveyV3Render({ legacy: LEGACY, ...draw(s) })
  const before = markers.length
  window.__surveyV3Render({ legacy: LEGACY, ...draw(s) })
  assert.equal(markers.length, before)
  window.__surveyV3Render({ legacy: LEGACY, ...draw(s, { selected: 'n1' }) })
  assert.equal(markers.length, before + 1)
  assert.equal(live(markers).length, 2)
  window.__surveyV3Render({ legacy: LEGACY, ...draw(store([node('n1')]), { selected: 'n1' }) })
  assert.equal(live(markers).length, 1)
})

test('map script: legacy overlay is drawn gray and can be switched off', () => {
  const { window, markers, lines } = mockMap()
  const legacy = { nodes: [{ id: 'old', lat: 1, lng: 1, label: 'old' }], lines: [[1, 1, 2, 2, 0], [1, 1, 3, 3, 1]] }
  window.__surveyV3Render({ legacy, nodes: [], edges: [] })
  assert.equal(live(markers).length, 1)
  assert.equal(markers[0].options.clickable, false)
  assert.equal(live(lines).length, 2)
  assert.equal(lines[1].options.strokeStyle, 'shortdash')
  window.__surveyV3Render({ legacy: LEGACY, nodes: [], edges: [] })
  assert.equal(live(markers).length, 0)
  assert.equal(live(lines).length, 0)
})

test('map script: running setup twice removes the first objects', () => {
  const { window, map, markers } = mockMap()
  window.__surveyV3Render({ legacy: LEGACY, ...draw(store([node('n1')])) })
  assert.equal(live(markers).length, 1)
  vm.runInNewContext(SETUP_JS, { window, map, naver: window.naver, Date, JSON, Object })
  assert.equal(live(markers).length, 0)
})

test('building cache keeps what the survey needs and survives bad values', () => {
  const storage = memoryStorage()
  assert.equal(B.saveBuildingCache(FIXTURE_BUILDINGS, storage), true)
  assert.deepEqual(storage.writes, ['hongikon.pathSurvey.v3.buildings'])
  const again = B.buildBuildingIndex(B.loadBuildingCache(storage))
  assert.equal(again.list.length, FIXTURE_BUILDINGS.length)
  assert.equal(again.byLetter.get('M').code, 'hongik_gym')
  assert.equal(again.byCode.get('hongik_b').rings.length, 2)
  // Same content does not write again.
  B.saveBuildingCache(FIXTURE_BUILDINGS, storage)
  assert.equal(storage.writes.length, 1)
  assert.deepEqual(B.loadBuildingCache(memoryStorage({ 'hongikon.pathSurvey.v3.buildings': '{bad' })), [])
  assert.deepEqual(B.loadBuildingCache(memoryStorage()), [])
})

test('map script: reports the world width for arrow keys only when it changes, and locks the map keys on request', () => {
  const { messages, map, mapListeners, window, LatLng } = mockMap()
  assert.deepEqual(messages.filter((m) => m.type === 'scale'), [], 'nothing before the map has a center')
  map.center = new LatLng(0, 0)
  mapListeners.idle()
  mapListeners.idle()
  // The mock projection has one pixel per degree.
  assert.deepEqual(messages.filter((m) => m.type === 'scale').map((m) => m.worldPx), [360])
  window.__surveyV3KeyLock(true)
  assert.equal(map.options.keyboardShortcuts, false)
  window.__surveyV3KeyLock(false)
  assert.equal(map.options.keyboardShortcuts, true)
})

test('map script: only the chain base point gets the ring', () => {
  const { window, markers } = mockMap()
  const base = { shape: 'circle', fill: '#000', ring: '#fff', ringWidth: 2, size: 18, num: '', letter: '', badge: '', dim: false, clickable: true, draggable: false, emphasized: false, lat: 1, lng: 1 }
  window.__surveyV3Render({ legacy: LEGACY, edges: [], nodes: [{ ...base, id: 'n1', anchor: true }, { ...base, id: 'n2', anchor: false }] })
  const html = (id) => live(markers).find((m) => m.title === id || m.options?.title === id)
  assert.ok(JSON.stringify(html('n1')).includes('data-anchor'))
  assert.ok(!JSON.stringify(html('n2')).includes('data-anchor'))
})

/** Runs the map script with a window that takes listeners, so that held keys can be tested. */
function keyedMap(s, extra) {
  const { window, map, naver, markers, messages, mapListeners, LatLng } = (() => {
    const made = mockMap()
    return { ...made, naver: made.window.naver }
  })()
  const handlers = {}
  window.addEventListener = (name, fn) => {
    handlers[name] = fn
  }
  window.removeEventListener = () => {}
  const input = { blurred: 0, blur() { this.blurred += 1 } }
  const canvas = {}
  const document = { getElementById: (id) => (id === 'map' ? { contains: (t) => t === canvas } : null), activeElement: input, body: {}, head: null }
  vm.runInNewContext(SETUP_JS, { window, map, naver, document, Date, JSON, Object })
  window.__surveyV3Render({ legacy: LEGACY, ...draw(s, extra) })
  const fire = (name, event = {}) => handlers[name]({ target: canvas, ...event })
  const marker = (id) => live(markers).find((m) => m.options.title === id)
  return { fire, marker, messages, mapListeners, LatLng, input, window }
}

test('map script: only the selected point can be dragged, and only while Shift is held', () => {
  const s = store([node('n1'), node('n2')])
  const { fire, marker, messages, LatLng } = keyedMap(s, { selected: 'n1' })
  assert.equal(marker('n1').options.draggable, false)
  fire('keydown', { code: 'ShiftLeft', shiftKey: true })
  assert.equal(marker('n1').options.draggable, true)
  assert.equal(marker('n2').options.draggable, false, 'not selected')
  const m = marker('n1')
  m.listeners.dragstart()
  fire('keyup', { code: 'ShiftLeft', shiftKey: false })
  assert.equal(m.options.draggable, true, 'letting go of Shift does not break a drag that has started')
  m.position = new LatLng(1, 2)
  m.listeners.dragend()
  assert.equal(m.options.draggable, false)
  assert.deepEqual(messages.filter((x) => x.type === 'move').map((x) => x.id), ['n1'])
  // A drag that somehow started without Shift goes back and is not reported.
  m.listeners.dragstart()
  m.position = new LatLng(5, 5)
  m.listeners.dragend()
  assert.equal(m.position.lat(), s.nodes[0].lat)
  assert.equal(messages.filter((x) => x.type === 'move').length, 1)
})

test('map script: the key held at the press decides the type, even when it is up before the click arrives', () => {
  const { fire, messages, mapListeners, LatLng, input } = keyedMap(store([]))
  const tap = () => {
    mapListeners.click({ coord: new LatLng(1, 2) })
    return messages.at(-1).place
  }
  for (const [code, type] of [['KeyN', 'basic'], ['KeyS', 'stairs'], ['KeyL', 'elevator'], ['KeyE', 'entrance']]) {
    fire('keydown', { code, key: 'Process' })
    fire('pointerdown')
    fire('keyup', { code })
    assert.equal(tap(), type)
  }
  fire('pointerdown')
  assert.equal(tap(), undefined, 'no key: a plain click')
  fire('keydown', { code: 'KeyS', metaKey: true })
  fire('pointerdown')
  assert.equal(tap(), undefined, 'Cmd+S is saving')
  fire('keydown', { code: 'KeyN', target: { tagName: 'INPUT' } })
  fire('pointerdown')
  assert.equal(tap(), undefined, 'typing in an input')
  assert.ok(input.blurred > 0, 'a press on the map takes the focus from the input, so Ctrl/Cmd + Z reaches the survey')
})
