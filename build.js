#!/usr/bin/env node
/* Construit dist/neonart-cards.js à partir de src/*.js (voir lib/bundle.js). */
'use strict';
const fs = require('fs'), path = require('path');
const acorn = require('acorn'), walk = require('acorn-walk'), bundle = require('./lib/bundle');
const SRC = path.join(__dirname, 'src');
const ORDER = ['clock', 'room', 'switch', 'homelab', 'router', 'slzb', 'adguard', 'wifi-mesh', 'nas', 'printer', 'unavailable', 'battery', 'appliances', 'pool', 'energy', 'climate', 'security', 'home'];
const names = fs.readdirSync(SRC).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3));
const order = ORDER.filter(n => names.includes(n)).concat(names.filter(n => !ORDER.includes(n)).sort());
// Ligne « /* @include core/x.js */ » : insère un fichier partagé (source unique, mise en commun ensuite par le bundler).
const inc = s => s.replace(/^\/\* @include ([\w./-]+) \*\/$/mg, (m, f) => fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\n$/, ''));
const sources = {}; order.forEach(n => { sources[n] = inc(fs.readFileSync(path.join(SRC, n + '.js'), 'utf8')); });
const version = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')).version;
const r = bundle(acorn, walk, sources, {order, version});
const dist = path.join(__dirname, 'dist'); fs.mkdirSync(dist, {recursive: true});
const file = path.join(dist, 'neonart-cards.js');
fs.writeFileSync(file, r.js);
const raw = Object.values(sources).reduce((s, c) => s + Buffer.byteLength(c), 0);
console.log(`${path.basename(file)} : ${(Buffer.byteLength(r.js) / 1024).toFixed(0)} Ko (sources ${(raw / 1024).toFixed(0)} Ko), socle commun : ${r.core} déclarations`);
r.stats.forEach(([n, a, b]) => console.log(`  ${n.padEnd(12)} ${String(b).padStart(3)} / ${a} déclarations mises en commun`));
