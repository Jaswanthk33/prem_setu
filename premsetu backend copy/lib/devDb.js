// lib/devDb.js
const fs = require('fs');
const path = require('path');
const FILE = path.join(process.cwd(), 'dev-data.json');

function read() {
  if (!fs.existsSync(FILE)) {
    const init = { jobs: [], photos: [], orders: [], payments: [], profiles: [] };
    fs.writeFileSync(FILE, JSON.stringify(init, null, 2));
  }
  return JSON.parse(fs.readFileSync(FILE, 'utf8'));
}

function write(data) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
}

const db = {
  insert(table, row) {
    const data = read();
    row.id = row.id || crypto.randomUUID();
    row.created_at = new Date().toISOString();
    data[table].push(row);
    write(data);
    return row;
  },

  update(table, id, changes) {
    const data = read();
    const idx = data[table].findIndex((r) => r.id === id);
    if (idx === -1) return null;
    data[table][idx] = { ...data[table][idx], ...changes, updated_at: new Date().toISOString() };
    write(data);
    return data[table][idx];
  },

  select(table, filter) {
    const data = read();
    if (!filter) return data[table];
    return data[table].filter((row) =>
      Object.keys(filter).every((k) => row[k] === filter[k])
    );
  },

  selectOne(table, filter) {
    return db.select(table, filter)[0] || null;
  }
};

module.exports = { db };
