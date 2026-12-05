"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { taka } from "@/lib/store";

const PAY_PHONE_KEY = "jxshoes-pay-phone";
type Info = { delivery_charge: number; payment_status: string; bkash_number: string };

export default function PayPage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = use(params);
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [info, setInfo] = useState<Info | null>(null);
  const [sender, setSender] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async (p: string) => {
    const { data } = await supabase.rpc("delivery_payment_info", {
      _order_number: Number(number),
      _phone: p,
    });
    const row = data?.[0];
    if (row) setInfo({ ...row, delivery_charge: Number(row.delivery_charge) });
    else if (p) toast.error("Order not found for this phone number");
  };

  useEffect(() => {
    const p = sessionStorage.getItem(PAY_PHONE_KEY) ?? "";
    setPhone(p);
    if (p) load(p);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(sender.replace(/[\s-]/g, ""))) {
      toast.error("সঠিক bKash নম্বর দিন (01XXXXXXXXX)");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("submit_delivery_payment", {
      _order_number: Number(number),
      _phone: phone,
      _sender: sender,
    });
    setBusy(false);
    if (error || !data) {
      toast.error("জমা দেওয়া যায়নি, আবার চেষ্টা করুন।");
      return;
    }
    sessionStorage.removeItem(PAY_PHONE_KEY);
    router.push(`/order-success/${number}`);
  };

  return (
    <StoreLayout>
      <div className="mx-auto max-w-md px-4 py-12">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">Order #{number}</p>
        <h1 className="mt-2 text-4xl font-bold uppercase">Pay delivery charge</h1>
        {!info ? (
          <form
            className="mt-6 space-y-3 rounded-lg bg-card p-5 shadow-sm"
            onSubmit={(e) => {
              e.preventDefault();
              load(phone);
            }}
          >
            <Label>অর্ডারের ফোন নম্বর</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" />
            <Button type="submit">Continue</Button>
          </form>
        ) : info.payment_status !== "unpaid" ? (
          <div className="mt-6 rounded-lg bg-card p-5 shadow-sm">
            <p>আপনার পেমেন্ট তথ্য জমা হয়েছে। আমরা যাচাই করে অর্ডার কনফার্ম করব।</p>
            <Button asChild className="mt-4">
              <Link href={`/order-success/${number}`}>Done</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-6 space-y-5 rounded-lg bg-card p-5 shadow-sm">
            <p className="text-muted-foreground">
              অর্ডার কনফার্ম করতে শুধু ডেলিভারি চার্জ bKash-এ <strong>Send Money</strong> করুন। বাকি টাকা পণ্য হাতে পেয়ে দেবেন।
            </p>
            <div className="rounded-md bg-secondary p-4">
              <p className="text-sm">পাঠাতে হবে</p>
              <p className="font-display text-4xl font-bold">{taka(info.delivery_charge)}</p>
              <p className="mt-3 text-sm">bKash নম্বর (Personal)</p>
              {info.bkash_number ? (
                <button
                  type="button"
                  className="flex items-center gap-2 font-display text-3xl font-bold"
                  onClick={() => {
                    navigator.clipboard.writeText(info.bkash_number);
                    toast.success("Copied");
                  }}
                >
                  {info.bkash_number} <Copy className="size-5" />
                </button>
              ) : (
                <p className="text-destructive">bKash নম্বর এখনো সেট করা হয়নি।</p>
              )}
            </div>
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              <li>bKash অ্যাপে Send Money বেছে নিন</li>
              <li>উপরের নম্বরে {taka(info.delivery_charge)} পাঠান, রেফারেন্সে #{number} লিখুন</li>
              <li>যে নম্বর থেকে পাঠিয়েছেন সেটি নিচে লিখুন</li>
            </ol>
            <form onSubmit={submit} className="space-y-3">
              <Label>যে bKash নম্বর থেকে পাঠিয়েছেন</Label>
              <Input
                inputMode="tel"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                placeholder="01XXXXXXXXX"
              />
              <Button type="submit" disabled={busy} className="w-full uppercase tracking-wider">
                {busy ? "Submitting…" : "Submit payment"}
              </Button>
            </form>
          </div>
        )}
      </div>
    </StoreLayout>
  );
}
