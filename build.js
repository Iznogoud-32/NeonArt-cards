#!/usr/bin/env node
/* Construit dist/hestia-neon-cards.js à partir de src/*.js (voir lib/bundle.js).
 * Option --test : renomme les éléments « neon-xxx » en « neonx-xxx » (tableau de bord de test). */
'use strict';
const fs = require('fs'), path = require('path');
const acorn = require('acorn'), walk = require('acorn-walk'), bundle = require('./lib/bundle');
const TEST = process.argv.includes('--test');
const SRC = path.join(__dirname, 'src');
const ORDER = ['primitives', 'room', 'switch', 'homelab', 'router', 'slzb', 'adguard', 'wifi-mesh', 'nas', 'printer', 'unavailable', 'battery', 'appliances', 'pool', 'energy', 'climate', 'security', 'home'];
const names = fs.readdirSync(SRC).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3));
const order = ORDER.filter(n => names.includes(n)).concat(names.filter(n => !ORDER.includes(n)).sort());
const sources = {}; order.forEach(n => { sources[n] = fs.readFileSync(path.join(SRC, n + '.js'), 'utf8'); });
const version = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')).version;
const r = bundle(acorn, walk, sources, {order, test: TEST, version});
const dist = path.join(__dirname, 'dist'); fs.mkdirSync(dist, {recursive: true});
const file = path.join(dist, TEST ? 'hestia-neon-cards-test.js' : 'hestia-neon-cards.js');
fs.writeFileSync(file, r.js);
const raw = Object.values(sources).reduce((s, c) => s + Buffer.byteLength(c), 0);
console.log(`${path.basename(file)} : ${(Buffer.byteLength(r.js) / 1024).toFixed(0)} Ko (sources ${(raw / 1024).toFixed(0)} Ko), socle commun : ${r.core} déclarations`);
r.stats.forEach(([n, a, b]) => console.log(`  ${n.padEnd(12)} ${String(b).padStart(3)} / ${a} déclarations mises en commun`));
