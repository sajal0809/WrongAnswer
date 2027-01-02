if (typeof module !== "undefined") var {oracle} = require("./engine")
// Each reference calculation is independent of the editable starter.
const problems = {
  max: {
    title: 'Maximum Subarray', tag: 'Dynamic programming',
    description: 'Return the largest sum of a nonempty contiguous subarray.',
    oracle,
    body: `int best = 0, sum = 0;
    for (int x : nums) {
        sum = max(0, sum) + x;
        best = max(best, sum);
    }
    return best;`,
    fix: ['best = 0', 'best = INT_MIN']
  },
  pair: {
    title: 'Zero Sum Pair', tag: 'Hashing',
    description: 'Return 1 if two distinct indices sum to zero, otherwise return 0.',
    oracle: a => +a.some((x, i) => a.slice(i + 1).includes(-x)),
    body: `unordered_set<int> seen;
    for (int x : nums) {
        seen.insert(x);
        if (seen.count(-x)) return 1;
    }
    return 0;`,
    fix: ['seen.insert(x);\n        if (seen.count(-x)) return 1;', 'if (seen.count(-x)) return 1;\n        seen.insert(x);']
  },
  distinct: {
    title: 'Distinct Values', tag: 'Sorting',
    description: 'Return the number of different integers in the array.',
    oracle: a => new Set(a).size,
    body: `vector<int> a = nums;
    sort(a.begin(), a.end());
    int count = 0;
    for (int i = 1; i < (int)a.size(); ++i) {
        if (a[i] != a[i-1]) ++count;
    }
    return count;`,
    fix: ['count = 0', 'count = 1']
  },
  profit: {
    title: 'Best Single Trade', tag: 'Greedy',
    description: 'Buy once and sell later. Return the maximum gain, or 0 if no trade helps. Prices may be negative.',
    oracle: a => Math.max(0, ...a.flatMap((v,i) => a.slice(i+1).map(w => w-v))),
    body: `int low = 0, gain = 0;
    for (int price : nums) {
        low = min(low, price);
        gain = max(gain, price - low);
    }
    return gain;`,
    fix: ['low = 0', 'low = nums[0]']
  }
}

function starter(problem, fixed = false) {
  const body = fixed ? problem.body.replace(...problem.fix) : problem.body
  return `int solve(const vector<int>& nums) {
    ${body}
}`
}


Object.assign(problems, {
  inversions: {
    title:'Inversion Count', tag:'Order statistics',
    description:'Count pairs i < j with nums[i] strictly larger than nums[j].',
    oracle:a=>a.reduce((s,x,j)=>s+a.slice(0,j).filter(y=>y>x).length,0),
    body:`int count = 0;
    for (int j = 0; j < (int)nums.size(); ++j)
        for (int i = 0; i < j; ++i)
            count += nums[i] >= nums[j];
    return count;`,
    fix:['>=','>']
  },
  runs: {
    title:'Longest Increasing Run', tag:'Linear scan',
    description:'Find the length of the longest strictly increasing contiguous segment.',
    oracle:a=>Math.max(...a.map((_,i)=>{
      let j=i
      while (j+1<a.length && a[j+1]>a[j]) j++
      return j-i+1
    })),
    body:`int best = 1, length = 1;
    for (int i = 1; i < (int)nums.size(); ++i) {
        length = nums[i] >= nums[i-1] ? length + 1 : 1;
        best = max(best, length);
    }
    return best;`,
    fix:['>=','>']
  },
  balance: {
    title:'Equilibrium Index', tag:'Prefix sums',
    description:'Return the first zero-based index with equal sums strictly to its left and right, or −1.',
    oracle:a=>a.findIndex((_,i)=>a.slice(0,i).reduce((s,x)=>s+x,0)===a.slice(i+1).reduce((s,x)=>s+x,0)),
    body:`int left = 0, right = accumulate(nums.begin(), nums.end(), 0);
    for (int i = 0; i < (int)nums.size(); ++i) {
        if (left == right) return i;
        right -= nums[i];
        left += nums[i];
    }
    return -1;`,
    fix:['if (left == right) return i;\n        right -= nums[i];','right -= nums[i];\n        if (left == right) return i;']
  },
  missing: {
    title:'First Missing Positive',tag:'Hashing',
    description:'Find the smallest strictly positive integer absent from the array.',
    oracle:a=>Array.from({length:a.length+1},(_,i)=>i+1).find(x=>!a.includes(x)),
    body:`unordered_set<int> seen(nums.begin(), nums.end());
    int x = 0;
    while (seen.count(x)) ++x;
    return x;`,
    fix:['x = 0','x = 1']
  },
  zeroSum: {
    title:'Zero Sum Subarrays',tag:'Prefix sums',
    description:'Count nonempty contiguous segments whose sum is zero.',
    oracle:a=>{
      let result=0
      for (let i=0;i<a.length;i++) {
        let s=0
        for (let j=i;j<a.length;j++) if ((s+=a[j])===0) result++
      }
      return result
    },
    body:`unordered_map<int, int> freq;
    int count = 0, sum = 0;
    for (int x : nums) {
        sum += x;
        count += freq[sum]++;
    }
    return count;`,
    fix:['int count = 0','freq[0] = 1;\n    int count = 0']
  },
  water: {
    title:'Trapped Rainwater',tag:'Two pointers',
    description:'Return the water trapped above unit-width columns of integer elevation.',
    oracle:a=>a.reduce((s,x,i)=>s+Math.min(Math.max(...a.slice(0,i+1)),Math.max(...a.slice(i)))-x,0),
    body:`int i = 0, j = (int)nums.size() - 1;
    int left = 0, right = 0, total = 0;
    while (i <= j) {
        if (nums[i] <= nums[j]) {
            left = max(left, nums[i]);
            total += left - nums[i++];
        } else {
            right = max(right, nums[j]);
            total += right - nums[j--];
        }
    }
    return total;`,
    fix:['left = 0, right = 0','left = nums[i], right = nums[j]']
  }
})

const explanations = {
  max:['reverse','Choose at least one element. A segment cannot skip positions. On an all-negative array return the least negative value.',[-2,1,-1,2],'The last three values sum to 2.',[-2,-1]],
  pair:['sort','Use each index at most once. Two zeros at distinct positions form a pair, but one zero alone does not.',[0,2,-2],'The last two values cancel.',[0]],
  distinct:['sort','Count a value once regardless of multiplicity or sign. Do not assume the input is sorted.',[2,-1,2,0],'The distinct values are −1, 0 and 2.',[1,1]],
  profit:['nonnegative','The purchase must precede the sale. Subtract the buy price from the sell price. Skipping the trade yields zero.',[2,-2,1],'Buy at −2 and sell at 1 for a gain of 3.',[2,1]],
  inversions:['nonnegative','Each ordered index pair contributes at most once. Equal values do not form an inversion.',[2,1,1],'The first value exceeds each later value.',[1,1]],
  runs:['nonnegative','Adjacent values must strictly increase. A tie starts a new run. A single element counts as a run.',[1,1,2],'The last two positions form the longest run.',[0]],
  balance:['none','Exclude the pivot itself. An empty side has sum zero. If several indices qualify, choose the smallest.',[1,2,1],'Index 1 has a sum of 1 on each side.',[2]],
  missing:['sort','Ignore duplicates, negative values and zero. The result is between 1 and the array length plus one.',[2,1,-1],'Both 1 and 2 appear, but 3 does not.',[0]],
  zeroSum:['reverse','Count overlapping segments separately. Different endpoint pairs are separate results, including single zeros.',[1,-1,0],'The first two, the final zero and the entire array each sum to zero.',[0,0]],
  water:['reverse','Elevations may be negative. Water can escape over either end. At each column the lower of the highest walls on either side sets the water line.',[2,-1,1],'The middle column holds two units up to height 1.',[-2]]
}
for (const [id, [property,detail,sample,reason,edge]] of Object.entries(explanations))
  Object.assign(problems[id], {property,detail,sample,reason,edge})

if (typeof module !== 'undefined') module.exports = {problems, starter}
