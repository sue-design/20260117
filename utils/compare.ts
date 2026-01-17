
export const normalize = (str: string) => {
  return str.trim().toLowerCase().replace(/[.,!?;:]/g, '').replace(/\s+/g, ' ');
};

export const getSimilarity = (s1: string, s2: string): number => {
  const n1 = normalize(s1);
  const n2 = normalize(s2);
  if (n1 === n2) return 1;
  if (n1.length === 0 || n2.length === 0) return 0;

  const costs = new Array();
  for (let i = 0; i <= n1.length; i++) {
    let lastValue = i;
    for (let j = 0; j <= n2.length; j++) {
      if (i === 0) costs[j] = j;
      else {
        if (j > 0) {
          let newValue = costs[j - 1];
          if (n1.charAt(i - 1) !== n2.charAt(j - 1))
            newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
          costs[j - 1] = lastValue;
          lastValue = newValue;
        }
      }
    }
    if (i > 0) costs[n2.length] = lastValue;
  }
  const distance = costs[n2.length];
  return 1 - distance / Math.max(n1.length, n2.length);
};

export interface DiffPart {
  type: 'match' | 'added' | 'removed';
  value: string;
}

// Simple diff helper
export const getDiff = (original: string, user: string): DiffPart[] => {
    const o = original.split('');
    const u = user.split('');
    const result: DiffPart[] = [];
    
    // This is a naive diff for UI display
    let i = 0, j = 0;
    while(i < o.length || j < u.length) {
        if (i < o.length && j < u.length && o[i] === u[j]) {
            result.push({ type: 'match', value: o[i] });
            i++; j++;
        } else if (j < u.length && (i >= o.length || o[i] !== u[j])) {
            result.push({ type: 'added', value: u[j] });
            j++;
        } else if (i < o.length) {
            result.push({ type: 'removed', value: o[i] });
            i++;
        }
    }
    return result;
};
