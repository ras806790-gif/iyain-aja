// function.js
const { blankMessage } = require('./bugs/blank');
const { lockChatV1 }  = require('./bugs/lockv1');
const { lockChatV2 }  = require('./bugs/lockchatv2');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const bugMap = {
  1: { name: 'Lock Chat v1', fn: lockChatV1 },
  2: { name: 'Blank',        fn: blankMessage },
  3: { name: 'Lock Chat v2', fn: lockChatV2 },
};

module.exports = { sleep, bugMap };