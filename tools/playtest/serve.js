// 게임을 이 컴퓨터에서 띄워요 (파이썬이 없어도 돼요). 실행: node tools/playtest/serve.js
const { serve } = require('./lib.js');
serve(8765).then((s) => console.log('게임 주소: http://localhost:' + s.address().port + '/  (끄려면 Ctrl+C)'));
