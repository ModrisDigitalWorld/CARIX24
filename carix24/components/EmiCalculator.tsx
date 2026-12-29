"use client";
import { useState } from "react";
import { DEFAULT_LOAN, emi } from "@/lib/format";
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
export default function EmiCalculator({ price }: { price: number }) {
  const [down, setDown] = useState(20), [rate, setRate] = useState(DEFAULT_LOAN.ratePct), [years, setYears] = useState(5);
  const loan = price * (1 - down / 100), m = emi(loan, rate, years * 12), total = m * years * 12;
  const Row = ({ l, v }: { l: string; v: string }) => <div className="flex justify-between border-b py-2 text-sm"><span className="text-slate-600">{l}</span><b>{v}</b></div>;
  return (
    <section className="rounded-2xl border bg-white p-5" aria-labelledby="emi-h">
      <h2 id="emi-h" className="mb-3 text-lg font-bold">EMI calculator</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm">Down payment: <b>{down}%</b><input type="range" min={0} max={50} step={5} value={down} onChange={(e) => setDown(+e.target.value)} className="w-full accent-green-600" /></label>
        <label className="text-sm">Interest rate: <b>{rate}%</b><input type="range" min={8} max={20} step={0.25} value={rate} onChange={(e) => setRate(+e.target.value)} className="w-full accent-green-600" /></label>
        <label className="text-sm">Tenure: <b>{years} yr</b><input type="range" min={1} max={7} step={1} value={years} onChange={(e) => setYears(+e.target.value)} className="w-full accent-green-600" /></label>
      </div>
      <div className="mt-3"><Row l="Loan amount" v={inr(loan)} /><Row l="Monthly EMI" v={inr(m)} /><Row l="Total interest" v={inr(total - loan)} /><Row l="Total payable" v={inr(total + price * down / 100)} /></div>
      <p className="mt-2 text-xs text-slate-500">Indicative only. Actual terms depend on the lender.</p>
    </section>
  );
}
