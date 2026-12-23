const test = require('node:test');
const assert = require('node:assert/strict');
const release = require('../.github/release.cjs');
test('development runs cannot publish',()=>{
  for (const ref of ['refs/heads/main','refs/heads/v1.0.0','refs/heads/feature/test'])
    assert.equal(release('push',ref),null);
  for (const event of ['workflow_dispatch','pull_request'])
    assert.equal(release(event,'refs/tags/v1.0.0'),null);
});
test('only supported release tags select stable or prerelease channels',()=>{
  assert.deepEqual(release('push','refs/tags/v0.1.0-beta.1'),{version:'0.1.0-beta.1',prerelease:true});
  assert.deepEqual(release('push','refs/tags/v1.0.0'),{version:'1.0.0',prerelease:false});
  for (const tag of ['v1','v1.0.0-beta','v1.0.0-beta.0','v1.0.0-rc.1/other','v1.0.0;echo'])
    assert.throws(()=>release('push','refs/tags/'+tag));
});

test('development and release uploads have complementary conditions and separate APKs',()=>{
  const workflow = require('node:fs').readFileSync(require.resolve('../.github/workflows/android.yml'),'utf8');
  const uploads = workflow.split(/^      - /m).filter(step=>step.includes('actions/upload-artifact@'));
  assert.equal(uploads.length,2);
  for (const [name,operator] of [['Tracker-Preview','!='],['Tracker-Plus','==']]) {
    const step = uploads.find(text=>text.includes('name: '+name+'\n'));
    assert.ok(step?.includes("if: steps.channel.outputs.publish "+operator+" 'true'"));
    assert.ok(step.includes('path: '+name+'.apk\n'));
  }
});
