import assert from 'node:assert/strict';
import { analyticsPath, analyticsReferrer, measurementId, isAdvancedRequestClick } from '../lib/analytics-policy';

const publicOrigin = 'https://iran-karafarin.com';
const testId = 'G-TEST123456';
assert.equal(measurementId(testId, publicOrigin), testId);
assert.equal(measurementId(' ' + testId + ' ', publicOrigin), testId);
for (const value of [undefined, '', 'not-a-tag', 'G-TEST<script>']) assert.equal(measurementId(value, publicOrigin), null);
for (const origin of ['https://ka.artemisclinics.com', 'http://localhost:3000', 'https://www.iran-karafarin.com']) assert.equal(measurementId(testId, origin), null);
for (const path of ['/', '/course/chapter-01', '/workbook/W-03-10', '/library', '/about', '/hamrah']) assert.equal(analyticsPath(path), path);
assert.equal(analyticsPath('/library/'), '/library');
for (const path of ['/course', '/memorial', '/memorial/', '/my-learning', '/search', '/offline', '/course/chapter-99', '/unknown', '/search?q=private', '/course?private=x', '/about#personal']) assert.equal(analyticsPath(path), null);
assert.equal(analyticsReferrer('https://example.com/private?q=secret#note'), 'https://example.com/');
assert.equal(analyticsReferrer(publicOrigin + '/memorial'), '');
assert.equal(analyticsReferrer(''), '');
console.log('PASS production-only GA4 configuration and analytics path/referrer privacy policy');

assert.equal(isAdvancedRequestClick('mailto:salam@iran-karafarin.com?subject=x&body=y', 'advanced'), true);
assert.equal(isAdvancedRequestClick('mailto:salam@iran-karafarin.com?subject=x', undefined), false);
assert.equal(isAdvancedRequestClick('mailto:other@example.com?subject=x', 'advanced'), false);
assert.equal(isAdvancedRequestClick('https://iran-karafarin.com/hamrah', 'advanced'), false);
console.log('PASS explicit advanced request click classification (no email payload)');
