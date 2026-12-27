/* eslint-disable react/prop-types */
import { useState } from "react";
import { Modal, Spin } from "antd";
import Tooltip from "@mui/material/Tooltip";
import { toast } from "react-toastify";

import ApiConfig from "../../../assets/js/ApiConfig";

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time

const toInt = (v) => {
  const n = parseInt(v, 10);
  return Number.isNaN(n) || n < 0 ? 0 : n;
};

/**
 * Sales return for one invoice. The backend reduces the invoice, restocks "good" items once
 * and records the return, so there is no need to edit the invoice or do a Stock In afterwards.
 */
const SalesReturnModal = ({ invoiceId, headers, setRelodeTable, children, toolTip = "Sales return" }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [invoice, setInvoice] = useState(null);
  const [rows, setRows] = useState([]);
  const [returnDate, setReturnDate] = useState(today());
  const [note, setNote] = useState("");

  const openModal = async () => {
    setOpen(true);
    setLoading(true);
    setReturnDate(today());
    setNote("");
    try {
      const res = await ApiConfig.get(`/invoiceShow/${invoiceId}`, { headers });
      if (res.data?.status) {
        const inv = res.data.data;
        setInvoice(inv);
        setRows(
          (inv.products || []).map((p) => ({
            product_id: p.product_id,
            name: p.product?.name || `Product #${p.product_id}`,
            pack_size: p.product?.pack_size || "",
            sold_qty: Number(p.quantity || 0),
            sold_bonus: Number(p.bonus_qty || 0),
            unit_price: Number(p.unit_price || 0),
            quantity: "",
            bonus_qty: "",
            condition: "good",
          }))
        );
      } else {
        toast.error(res.data?.message || "Invoice not found");
        setOpen(false);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load invoice");
      setOpen(false);
    } finally {
      setLoading(false);
    }
  };

  const updateRow = (index, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
  };

  // Estimate only; the server recalculates with the invoice's own rounding
  const totalPrice = Number(invoice?.total_price || 0);
  const discountRate = totalPrice > 0 ? Number(invoice?.discount || 0) / totalPrice : 0;
  const returnValue = rows.reduce((sum, r) => sum + toInt(r.quantity) * r.unit_price, 0);
  const estimatedReduction = returnValue * (1 - discountRate);

  const rowError = (r) => {
    if (toInt(r.quantity) > r.sold_qty) return `Max ${r.sold_qty}`;
    if (toInt(r.bonus_qty) > r.sold_bonus) return `Max bonus ${r.sold_bonus}`;
    return null;
  };
  const hasErrors = rows.some(rowError);
  const hasAnyReturn = rows.some((r) => toInt(r.quantity) + toInt(r.bonus_qty) > 0);

  const handleSubmit = async () => {
    if (!hasAnyReturn) {
      toast.error("Enter a return quantity for at least one product.");
      return;
    }
    if (hasErrors) {
      toast.error("Return quantity cannot be more than the invoice quantity.");
      return;
    }

    const items = rows
      .filter((r) => toInt(r.quantity) + toInt(r.bonus_qty) > 0)
      .map((r) => ({
        product_id: r.product_id,
        quantity: toInt(r.quantity),
        bonus_qty: toInt(r.bonus_qty),
        condition: r.condition,
      }));

    const summary = items
      .map((i) => {
        const r = rows.find((x) => x.product_id === i.product_id);
        return `${r.name}: ${i.quantity}${i.bonus_qty ? ` + ${i.bonus_qty} bonus` : ""} (${i.condition})`;
      })
      .join("\n");
    if (!window.confirm(`Save this sales return?\n\n${summary}\n\nThe invoice and customer due will be reduced, and good items will be added back to stock.`)) {
      return;
    }

    try {
      setSaving(true);
      const res = await ApiConfig.post(
        `/salesReturnStore/${invoiceId}`,
        { return_date: returnDate, note, items },
        { headers }
      );
      if (res.data?.status) {
        toast.success(res.data.message || "Sales return saved");
        setOpen(false);
        if (setRelodeTable) setRelodeTable((prev) => !prev);
      } else {
        toast.error(res.data?.message || "Failed to save sales return");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to save sales return");
    } finally {
      setSaving(false);
    }
  };

  const inputCls = "w-16 border border-gray-300 rounded px-1 py-0.5 text-center outline-none focus:border-blue-500";

  return (
    <>
      <Tooltip title={toolTip} placement="bottom">
        <button type="button" onClick={openModal} className="bg-transparent border-0 p-0 cursor-pointer">
          {children}
        </button>
      </Tooltip>

      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        onOk={handleSubmit}
        okText="Save return"
        okButtonProps={{ loading: saving, disabled: loading || hasErrors || !hasAnyReturn }}
        width={820}
        centered
        destroyOnClose
        title={`Sales return${invoice?.invoiceId ? ` - ${invoice.invoiceId}` : ""}`}
      >
        {loading || !invoice ? (
          <div className="flex justify-center p-10">
            <Spin size="large" />
          </div>
        ) : (
          <div className="text-sm">
            <div className="flex flex-wrap gap-x-6 gap-y-1 mb-3 text-slate-700">
              <span>
                <strong>Customer:</strong> {invoice.customer?.customer_name || "-"}
              </span>
              <span>
                <strong>Sale date:</strong> {String(invoice.sale_date || "").slice(0, 10)}
              </span>
              <span>
                <strong>Grand total:</strong> Tk {invoice.grand_total}
              </span>
              {discountRate > 0 && (
                <span>
                  <strong>Discount:</strong> {(discountRate * 100).toFixed(2)}%
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border border-gray-300 text-center">
                <thead>
                  <tr className="bg-gray-200 h-[34px]">
                    <th className="border border-gray-300 px-1 text-left">Product</th>
                    <th className="border border-gray-300 px-1">Price</th>
                    <th className="border border-gray-300 px-1">Invoice qty</th>
                    <th className="border border-gray-300 px-1">Invoice bonus</th>
                    <th className="border border-gray-300 px-1">Return qty</th>
                    <th className="border border-gray-300 px-1">Return bonus</th>
                    <th className="border border-gray-300 px-1">Condition</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => {
                    const err = rowError(r);
                    return (
                      <tr key={r.product_id} className={`h-[38px] ${err ? "bg-red-50" : ""}`}>
                        <td className="border border-gray-300 px-1 text-left">
                          <div className="font-semibold">{r.name}</div>
                          {r.pack_size && <div className="text-xs text-slate-500">{r.pack_size}</div>}
                        </td>
                        <td className="border border-gray-300 px-1">{r.unit_price}</td>
                        <td className="border border-gray-300 px-1">{r.sold_qty}</td>
                        <td className="border border-gray-300 px-1">{r.sold_bonus}</td>
                        <td className="border border-gray-300 px-1">
                          <input
                            type="number"
                            min="0"
                            max={r.sold_qty}
                            className={inputCls}
                            value={r.quantity}
                            disabled={r.sold_qty === 0}
                            onChange={(e) => updateRow(i, "quantity", e.target.value)}
                          />
                        </td>
                        <td className="border border-gray-300 px-1">
                          <input
                            type="number"
                            min="0"
                            max={r.sold_bonus}
                            className={inputCls}
                            value={r.bonus_qty}
                            disabled={r.sold_bonus === 0}
                            onChange={(e) => updateRow(i, "bonus_qty", e.target.value)}
                          />
                          {err && <div className="text-[11px] text-red-600">{err}</div>}
                        </td>
                        <td className="border border-gray-300 px-1">
                          <select
                            className="border border-gray-300 rounded px-1 py-0.5 outline-none"
                            value={r.condition}
                            onChange={(e) => updateRow(i, "condition", e.target.value)}
                          >
                            <option value="good">Good (to stock)</option>
                            <option value="damaged">Damaged</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-4 mt-3">
              <label className="flex flex-col text-xs font-semibold text-slate-700">
                Return date
                <input
                  type="date"
                  className="border border-gray-300 rounded px-2 py-1 mt-1 font-normal text-sm"
                  value={returnDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                />
              </label>
              <label className="flex flex-col flex-1 min-w-[220px] text-xs font-semibold text-slate-700">
                Note (optional)
                <input
                  type="text"
                  className="border border-gray-300 rounded px-2 py-1 mt-1 font-normal text-sm"
                  placeholder="e.g. expired, wrong product, customer returned"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
            </div>

            <div className="mt-3 p-2 rounded bg-orange-50 border border-orange-200 text-slate-700">
              Return value: <strong>Tk {returnValue.toFixed(2)}</strong>
              {discountRate > 0 && (
                <> &nbsp;→ after {(discountRate * 100).toFixed(2)}% discount: <strong>≈ Tk {estimatedReduction.toFixed(2)}</strong></>
              )}
              <div className="text-xs text-slate-500 mt-1">
                Invoice total and customer due will go down by this amount. Good items go back to stock
                automatically — do not edit the invoice or do a Stock In for these items.
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};

export default SalesReturnModal;
