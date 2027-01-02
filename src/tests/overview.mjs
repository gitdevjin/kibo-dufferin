import assert from "node:assert/strict";
import { summarize, range } from "../lib/statistics-overview.ts";
const today = "2027-01-01";
assert.equal(range("2026-02-30",today,today),null);
assert.equal(range(today,"2027-01-02",today),null);
assert.equal(range("2025-01-01",today,today),null);
assert.equal(range(today,"2026-12-31",today),null);
assert.equal(range("2026-12-26",today,today).previousStart,"2026-12-19");
assert.equal(range("2024-02-28","2024-03-01",today).days,3);
const base = {productId:1,name:"Salmon",displayOrder:1,category:"Sushi",receivedQty:10,
leftoverQty:2,beforeDiscountQty:null,costPrice:5,sellingPrice:10};
const records = new Map([
 ["2026-12-30",[base,{...base,productId:2,receivedQty:0,leftoverQty:null}]],
 [today,[{...base,receivedQty:90,leftoverQty:3},{...base,productId:2,leftoverQty:null},
 {...base,productId:3,beforeDiscountQty:1}]],
]);
let calls=0;
const result=summarize("2026-12-30",3,records,rows=>{
 calls++;
 const first = rows[0].receivedQty === 10;
 return {isFinancialPartial:!first,estimatedRevenue:first?80:870,
 leftoverCost:first?10:15,profitAfterWaste:first?30:420};
});
assert.equal(calls,2);
assert.equal(result.daily[1].sold,null);
assert.equal(result.covered,2);
assert.equal(result.excluded,2);
assert.equal(result.metrics.sold,95);
assert.equal(result.metrics.wasteRate,5);
assert.equal(result.metrics.profitAfterWaste,450);
assert.equal(result.metrics.profitMargin,100*450/950);
assert.equal(result.partial,true);
assert.equal(result.categories[0].value,95);
assert.equal(result.best[0].sold,95);
assert.equal(result.wasted[0].leftover,5);
const empty=summarize(today,1,new Map(),()=>assert.fail());
assert.equal(empty.metrics.received,null);
assert.equal(empty.metrics.estimatedRevenue,null);
console.log("Overview checks passed");
