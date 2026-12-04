const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const utils = require('../../../lib/utils');

describe('utils', function () {
  describe('.replaceLegacyKeys', function () {
    it('should correct vars', function () {
      const tests = [
        {
          input: {
            browserName: 'chromium',
          },
          output: {
            browser: 'chromium',
          },
        },
        {
          input: {
            video: true,
          },
          output: {},
        },
        {
          input: {
            headful: true,
          },
          output: {
            headed: true,
          },
        },
      ];
      for (const tt of tests) {
        const output = utils.replaceLegacyKeys(tt.input);
        expect(output).toMatchObject(tt.output);
      }
    });
  });

  describe('.macOS15BrowsersPath', function () {
    let bundleDir;

    beforeEach(function () {
      bundleDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bundle-'));
      fs.mkdirSync(path.join(bundleDir, 'Cache-mac15'));
    });

    afterEach(function () {
      fs.rmSync(bundleDir, { recursive: true, force: true });
    });

    it.each([
      ['24.6.0', 'macOS 15'],
      ['23.6.0', 'macOS 14'],
    ])('should use Cache-mac15 on Darwin %s (%s)', function (release) {
      expect(utils.macOS15BrowsersPath(bundleDir, 'darwin', release)).toBe(
        path.join(bundleDir, 'Cache-mac15'),
      );
    });

    it.each([
      ['25.4.0', 'macOS 26'],
      ['26.0.0', 'macOS 27'],
    ])('should keep the default cache on Darwin %s (%s)', function (release) {
      expect(
        utils.macOS15BrowsersPath(bundleDir, 'darwin', release),
      ).toBeUndefined();
    });

    it('should keep the default cache when the bundle has no Cache-mac15', function () {
      fs.rmSync(path.join(bundleDir, 'Cache-mac15'), { recursive: true });
      expect(
        utils.macOS15BrowsersPath(bundleDir, 'darwin', '24.6.0'),
      ).toBeUndefined();
    });

    it('should keep the default cache off macOS', function () {
      expect(
        utils.macOS15BrowsersPath(bundleDir, 'win32', '10.0.26100'),
      ).toBeUndefined();
    });
  });
});
