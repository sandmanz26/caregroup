// Resolve only this project's node_modules. The parent repo (../node_modules) hosts the web apps
// with a different React; letting Metro pick it up would bundle two copies of `react`.
// (expo-doctor forbids overriding resolver.disableHierarchicalLookup, so the parent directory is
// excluded with blockList instead. Nested packages still resolve from their own node_modules.)
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const escape = (p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const parentModules = new RegExp(`^${escape(path.resolve(__dirname, '..', 'node_modules'))}[\\\\/].*`);
const existing = config.resolver.blockList;

config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];
config.resolver.blockList = [...(Array.isArray(existing) ? existing : existing ? [existing] : []), parentModules];

module.exports = config;
