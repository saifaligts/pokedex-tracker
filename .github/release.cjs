// Only explicit version-tag pushes may reach signing. Branch names are untrusted.
function release(event, ref) {
  if (event !== 'push' || !ref.startsWith('refs/tags/')) return null;
  const tag = ref.slice('refs/tags/'.length);
  if (!/^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-(?:alpha|beta|rc)\.[1-9]\d*)?$/.test(tag))
    throw Error('Expected vX.Y.Z or vX.Y.Z-beta.N, alpha.N or rc.N');
  return {version:tag.slice(1), prerelease:tag.includes('-')};
}
module.exports = release;
if (require.main === module) {
  const {GITHUB_EVENT_NAME, GITHUB_REF, GITHUB_OUTPUT, GITHUB_ENV} = process.env;
  const info = release(GITHUB_EVENT_NAME, GITHUB_REF);
  if (info) {
    const {execFileSync} = require('node:child_process');
    const {appendFileSync} = require('node:fs');
    execFileSync('git',['merge-base','--is-ancestor','HEAD','origin/main']);
    appendFileSync(GITHUB_ENV,'TRACKER_VERSION_NAME='+info.version+'\n');
    appendFileSync(GITHUB_OUTPUT,'publish=true\nprerelease='+info.prerelease+'\n');
  }
}
