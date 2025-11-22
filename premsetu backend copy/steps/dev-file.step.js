// steps/dev-file.step.js
module.exports.config = {
  name: 'DevFile',
  type: 'api',
  path: '/dev-file/:p',
  method: 'GET',
  emits: []
};

module.exports.handler = async (req) => {
  const filePath = decodeURIComponent(req.params.p);
  return { status: 200, body: { msg: 'Simulated file: ' + filePath } };
};
