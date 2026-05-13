const fs = require('fs');

function resolveConflicts(content, resolver) {
  const lines = content.split('\n');
  const result = [];
  let state = 'normal';
  let headLines = [];
  let otherLines = [];
  let conflictIndex = 0;

  for (const line of lines) {
    if (line.startsWith('<<<<<<< ')) {
      state = 'head'; headLines = []; otherLines = [];
    } else if (line === '=======' && (state === 'head' || state === 'other')) {
      state = 'other';
    } else if (line.startsWith('>>>>>>> ') && (state === 'head' || state === 'other')) {
      result.push(...resolver(headLines, otherLines, conflictIndex++));
      state = 'normal';
    } else {
      if (state === 'head') headLines.push(line);
      else if (state === 'other') otherLines.push(line);
      else result.push(line);
    }
  }
  return result.join('\n');
}

const pickHead  = (h) => h;
const pickOther = (h, o) => o;
const keepBoth  = (h, o) => [...h, ...o];

function fix(filepath, resolver, postProcess) {
  if (!fs.existsSync(filepath)) return;
  const raw = fs.readFileSync(filepath, 'utf8');
  let resolved = resolveConflicts(raw, resolver);
  if (postProcess) resolved = postProcess(resolved);
  fs.writeFileSync(filepath, resolved, 'utf8');
  const still = resolved.includes('<<<<<<<') || resolved.includes('>>>>>>>');
  console.log((still ? 'WARN ' : 'OK   ') + filepath.replace(process.cwd() + '/', ''));
}

fix('scripts/post-merge.sh',                            pickHead);
fix('scripts/github-push.sh',                           pickHead);
fix('client/src/components/video-drop-zone.tsx',        pickHead);
fix('client/src/hooks/use-subscription.ts',             pickOther);
fix('client/src/pages/subscribe.tsx',                   pickHead);
fix('automation/token.json',                            pickOther);
fix('AI_Processed/Metadata_CSV/shorts_data.csv',        keepBoth);

fix('client/src/App.tsx', (head, other) => {
  if (head.join('\n').includes('useReferralTracking') && other.join('\n').includes('/onboarding')) {
    return [
      '  useReferralTracking(isAuthenticated);',
      '',
      '  const publicPaths = ["/privacy", "/terms", "/contact", "/onboarding"];'
    ];
  }
  return keepBoth(head, other);
});

fix('shared/schema.ts', (head, other) => {
  const h = head.join('\n');
  if (h.includes('varchar') && h.includes('import')) {
    return ['import { pgTable, text, serial, integer, boolean, timestamp, index, varchar, unique } from "drizzle-orm/pg-core";'];
  }
  return keepBoth(head, other);
});

let conflictCount = 0;
fix('server/routes.ts', (head, other) => {
  conflictCount++;
  const h = head.join('\n'), o = other.join('\n');

  if (h.includes('registerStripeRoutes') && o.includes('registerPaymentRoutes')) {
    return [
      '  registerPaymentRoutes(app);',
      '',
      '  // Google domain verification route',
      "  app.get(/^\\/google[a-zA-Z0-9_-]+\\.html$/, (req: Request, res: Response) => {",
      '    const verificationContent = process.env.GOOGLE_SITE_VERIFICATION;',
      '    if (!verificationContent) {',
      '      return res.status(404).send("Not found");',
      '    }',
      '    res.setHeader("Content-Type", "text/html");',
      '    res.send(verificationContent);',
      '  });'
    ];
  }
  if (h.includes('aiPreviewSchema')) return head;
  if (h.includes('aiChatSchema') && o.includes('audioUpload')) {
    return [...head, '  });', '', ...other];
  }
  if (h.includes('postsPerDay: postsPerDay ||')) return other;
  if (h.includes('brandingSchema')) return head;
  if (h.includes('requireAdmin') && o.includes('toolsUploadDir')) {
    return [...head, '    }', '  });', '', ...other];
  }
  return keepBoth(head, other);
}, (resolved) => {
  // Remove the orphaned Google-route fragment that appears after conflict #1 resolution
  return resolved.replace(
    /(\s*\}\);\n)\s*\}\n\s*res\.setHeader\("Content-Type", "text\/html"\);\n\s*res\.send\(verificationContent\);\n\s*\}\);\n(\n\s*\/\/ OAuth info)/,
    '$1$2'
  );
});

console.log('\nAll done! (routes.ts: ' + conflictCount + ' conflicts resolved)');
