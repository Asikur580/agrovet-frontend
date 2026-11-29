/* eslint-disable react/prop-types */
import React, { useState, useEffect, useContext, useCallback, useMemo } from "react";
import { HelmetProvider, Helmet } from "react-helmet-async";
import { Modal, Spin } from "antd";
import { toast } from "react-toastify";
import {
  FaCircleCheck,
  FaCircleXmark,
  FaMagnifyingGlass,
  FaReceipt,
  FaClock,
  FaUser,
  FaStore,
  FaCalendarDays,
  FaEye,
  FaMoneyBillWave,
  FaTriangleExclamation,
} from "react-icons/fa6";

import ApiConfig, { imgUrl } from "../../../assets/js/ApiConfig";
import { AuthContext } from "../../../context/AuthContext";
import "./PaymentApprovals.css";

const PaymentApprovals = ({ setLoader }) => {
  const { headers, userRole } = useContext(AuthContext);

  const canApprove = useMemo(
    () => ["Developer", "Payment-approve"].some((item) => userRole?.includes(item)),
    [userRole]
  );
  const canReject = useMemo(
    () => ["Developer", "Payment-reject"].some((item) => userRole?.includes(item)),
    [userRole]
  );

  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Action states
  const [processingId, setProcessingId] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectingPayment, setRejectingPayment] = useState(null);
  const [rejectionNote, setRejectionNote] = useState("");

  const fetchPendingPayments = useCallback(async () => {
    try {
      setLoading(true);
      if (setLoader) setLoader(true);
      const res = await ApiConfig.get("/payments/pending", { headers });
      if (res.data?.status) {
        setPayments(res.data.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch pending payments:", err);
      toast.error("Failed to load pending payments.");
    } finally {
      setLoading(false);
      if (setLoader) setLoader(false);
    }
  }, [headers, setLoader]);

  useEffect(() => {
    fetchPendingPayments();
  }, [fetchPendingPayments]);

  const handleApprove = async (payment) => {
    if (!window.confirm(`Are you sure you want to approve Tk ${Number(payment.amount).toLocaleString("en-IN")} from ${payment.customer?.customer_name || "Customer"}? This will adjust dues and send confirmation SMS.`)) {
      return;
    }

    try {
      setProcessingId(payment.id);
      const res = await ApiConfig.post(`/payments/${payment.id}/approve`, {}, { headers });
      if (res.data?.status) {
        toast.success(res.data.message || "Payment approved successfully!");
        setPayments((prev) => prev.filter((p) => p.id !== payment.id));
      } else {
        toast.error(res.data?.message || "Failed to approve payment.");
      }
    } catch (err) {
      console.error("Approval error:", err);
      toast.error(err.response?.data?.message || "Error approving payment.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleOpenRejectModal = (payment) => {
    setRejectingPayment(payment);
    setRejectionNote("");
    setRejectModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectionNote.trim()) {
      toast.error("Please enter a reason for rejection.");
      return;
    }

    try {
      setProcessingId(rejectingPayment.id);
      const res = await ApiConfig.post(
        `/payments/${rejectingPayment.id}/reject`,
        { rejection_note: rejectionNote.trim() },
        { headers }
      );
      if (res.data?.status) {
        toast.success("Payment rejected successfully.");
        setPayments((prev) => prev.filter((p) => p.id !== rejectingPayment.id));
        setRejectModalOpen(false);
        setRejectingPayment(null);
      } else {
        toast.error(res.data?.message || "Failed to reject payment.");
      }
    } catch (err) {
      console.error("Rejection error:", err);
      toast.error(err.response?.data?.message || "Error rejecting payment.");
    } finally {
      setProcessingId(null);
    }
  };

  const filteredPayments = useMemo(() => {
    if (!searchQuery.trim()) return payments;
    const q = searchQuery.toLowerCase().trim();
    return payments.filter(
      (p) =>
        p.customer?.customer_name?.toLowerCase().includes(q) ||
        p.employee?.name?.toLowerCase().includes(q) ||
        p.employee?.employee_id?.toLowerCase().includes(q) ||
        p.note?.toLowerCase().includes(q) ||
        String(p.amount).includes(q)
    );
  }, [payments, searchQuery]);

  const totalPendingAmount = useMemo(() => {
    return payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  }, [payments]);

  const formatCurrency = (val) => {
    return "Tk " + Number(val || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  return (
    <HelmetProvider>
      <Helmet>
        <title>Payment Approvals - Radiant Agrovet</title>
      </Helmet>

      <div className="PaymentApprovals content animated fadeInDown">
        {/* Header */}
        <div className="PaymentApprovals-header">
          <div className="flex items-center gap-3">
            <div className="PaymentApprovals-header-icon">
              <FaReceipt size={22} />
            </div>
            <div>
              <h1 className="page-title text-xl font-bold text-slate-800 m-0">
                Payment Approvals
              </h1>
              <p className="text-xs text-slate-500 m-0 mt-0.5">
                Review receipt slips, verify collections and approve payments into ledger
              </p>
            </div>
          </div>

          <div className="PaymentApprovals-stats">
            <div className="PaymentApprovals-stat-card pending">
              <FaClock size={16} />
              <div>
                <div className="PaymentApprovals-stat-val">{payments.length}</div>
                <div className="PaymentApprovals-stat-lbl">Pending Requests</div>
              </div>
            </div>
            <div className="PaymentApprovals-stat-card total-amt">
              <FaMoneyBillWave size={16} />
              <div>
                <div className="PaymentApprovals-stat-val">{formatCurrency(totalPendingAmount)}</div>
                <div className="PaymentApprovals-stat-lbl">Total Amount</div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="PaymentApprovals-filters">
          <div className="PaymentApprovals-search">
            <FaMagnifyingGlass className="PaymentApprovals-search-icon" size={13} />
            <input
              type="text"
              placeholder="Search by customer, sales officer, amount, notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={fetchPendingPayments}
            className="px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition"
          >
            Refresh
          </button>
        </div>

        {/* Content list */}
        {loading && !payments.length ? (
          <div className="flex justify-center p-12">
            <Spin size="large" />
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="PaymentApprovals-empty">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <FaCircleCheck size={32} />
            </div>
            <h3 className="text-base font-bold text-slate-700 m-0 mb-1">
              {searchQuery ? "No matching payment requests found" : "All Caught Up!"}
            </h3>
            <p className="text-xs text-slate-500 m-0">
              {searchQuery
                ? "Try adjusting your search criteria"
                : "No pending payment collections awaiting approval right now."}
            </p>
          </div>
        ) : (
          <div className="PaymentApprovals-grid">
            {filteredPayments.map((p) => {
              const isProcessing = processingId === p.id;
              const imageUrl = p.receipt_image ? `${imgUrl}${p.receipt_image}` : null;

              return (
                <div key={p.id} className="PaymentApprovals-card">
                  <div className="PaymentApprovals-card-header">
                    <div className="flex items-center gap-2">
                      <FaCalendarDays size={12} className="text-slate-400" />
                      <span className="text-xs font-semibold text-slate-600">
                        {p.payment_date || "N/A"}
                      </span>
                    </div>
                    <span className="PaymentApprovals-badge-pending">
                      <FaClock size={10} /> Pending Approval
                    </span>
                  </div>

                  <div className="PaymentApprovals-card-body">
                    {/* Amount Banner */}
                    <div className="PaymentApprovals-amount-banner">
                      <div>
                        <span className="text-[11px] font-semibold text-emerald-800 uppercase block">
                          Collected Amount
                        </span>
                        <div className="PaymentApprovals-amount-val">
                          {formatCurrency(p.amount)}
                        </div>
                      </div>
                      <span className="PaymentApprovals-method-pill">{p.payment_method}</span>
                    </div>

                    {/* Customer */}
                    <div className="PaymentApprovals-meta-row">
                      <span className="PaymentApprovals-meta-lbl flex items-center gap-1.5">
                        <FaStore size={12} /> Customer:
                      </span>
                      <span className="PaymentApprovals-meta-val">
                        <div className="font-bold text-slate-800">
                          {p.customer?.customer_name || "N/A"}
                        </div>
                        {p.customer?.phone && (
                          <div className="text-[11px] text-slate-500">{p.customer.phone}</div>
                        )}
                      </span>
                    </div>

                    {/* Officer */}
                    <div className="PaymentApprovals-meta-row">
                      <span className="PaymentApprovals-meta-lbl flex items-center gap-1.5">
                        <FaUser size={12} /> Officer:
                      </span>
                      <span className="PaymentApprovals-meta-val text-slate-700">
                        {p.employee?.name || "N/A"}{" "}
                        {p.employee?.employee_id ? `(${p.employee.employee_id})` : ""}
                      </span>
                    </div>

                    {/* Note if any */}
                    {p.note && (
                      <div className="bg-slate-50 border border-slate-200 rounded p-2 text-xs text-slate-600">
                        <span className="font-semibold text-slate-700 block mb-0.5">Remarks / Cheque:</span>
                        {p.note}
                      </div>
                    )}

                    {/* Receipt Image Preview */}
                    <div className="mt-1">
                      <span className="text-xs font-semibold text-slate-600 block mb-1">
                        Receipt / Bank Slip:
                      </span>
                      {imageUrl ? (
                        <div
                          onClick={() => setPreviewImage(imageUrl)}
                          className="PaymentApprovals-receipt-preview"
                          title="Click to zoom receipt"
                        >
                          <div className="flex items-center gap-2">
                            <img
                              src={imageUrl}
                              alt="Receipt Thumbnail"
                              className="PaymentApprovals-receipt-thumb"
                            />
                            <div>
                              <div className="text-xs font-semibold text-slate-800">
                                Slip Image Attached
                              </div>
                              <div className="text-[10px] text-blue-600 flex items-center gap-1">
                                <FaEye size={10} /> Click to inspect full slip
                              </div>
                            </div>
                          </div>
                          <span className="text-xs text-slate-400">🔍</span>
                        </div>
                      ) : (
                        <div className="border border-dashed border-slate-300 rounded p-2.5 text-center text-xs text-slate-400 italic">
                          No receipt image uploaded
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="PaymentApprovals-card-actions">
                    {canApprove && (
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => handleApprove(p)}
                        className="PaymentApprovals-btn-approve"
                      >
                        <FaCircleCheck size={14} />
                        <span>{isProcessing ? "Processing..." : "Approve & Post"}</span>
                      </button>
                    )}

                    {canReject && (
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => handleOpenRejectModal(p)}
                        className="PaymentApprovals-btn-reject"
                      >
                        <FaCircleXmark size={14} />
                        <span>Reject</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Receipt Full Preview Modal */}
        <Modal
          open={!!previewImage}
          onCancel={() => setPreviewImage(null)}
          footer={null}
          width={700}
          centered
          title="Payment Receipt / Deposit Slip Preview"
        >
          {previewImage && (
            <div className="text-center p-2">
              <img
                src={previewImage}
                alt="Receipt Full Preview"
                className="max-h-[75vh] max-w-full rounded mx-auto object-contain shadow"
              />
              <div className="mt-3">
                <a
                  href={previewImage}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-blue-600 hover:underline font-semibold"
                >
                  Open Original Image in New Tab
                </a>
              </div>
            </div>
          )}
        </Modal>

        {/* Reject Reason Modal */}
        <Modal
          open={rejectModalOpen}
          onCancel={() => {
            setRejectModalOpen(false);
            setRejectingPayment(null);
          }}
          title={
            <div className="flex items-center gap-2 text-red-600">
              <FaTriangleExclamation />
              <span>Reject Payment Request</span>
            </div>
          }
          onOk={handleConfirmReject}
          okText="Confirm Reject"
          okButtonProps={{ danger: true, loading: processingId === rejectingPayment?.id }}
          centered
        >
          {rejectingPayment && (
            <div>
              <p className="text-xs text-slate-600 mb-2">
                Rejecting collection of <strong>Tk {rejectingPayment.amount}</strong> from{" "}
                <strong>{rejectingPayment.customer?.customer_name}</strong> (by{" "}
                {rejectingPayment.employee?.name}).
              </p>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reason for Rejection:
              </label>
              <textarea
                rows={3}
                value={rejectionNote}
                onChange={(e) => setRejectionNote(e.target.value)}
                placeholder="e.g. Bank slip amount mismatch, Cash not received in office, Duplicate entry..."
                className="w-full border border-gray-300 rounded p-2 text-xs outline-none focus:border-red-500"
              />
            </div>
          )}
        </Modal>
      </div>
    </HelmetProvider>
  );
};

export default React.memo(PaymentApprovals);
