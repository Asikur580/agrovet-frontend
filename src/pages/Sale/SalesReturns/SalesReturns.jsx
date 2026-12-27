import { useState, useEffect, useContext, useMemo, useCallback } from "react";
import { HelmetProvider, Helmet } from "react-helmet-async";
import DataTable from "react-data-table-component";
import { Link, Navigate } from "react-router-dom";

//=>>> Css
import "../../../assets/css/DataTable.css";

//=>>> Utilities
import ApiConfig from "../../../assets/js/ApiConfig";
import { AuthContext } from "../../../context/AuthContext";
import { TableStyles, rowPerPage } from "../../../assets/js/Utility";
import useStickyScroll from "../../../hooks/useStickyScroll";
import { canViewSalesReturns } from "../../../assets/js/salesReturnAccess";

const money = (v) =>
  "Tk " + Number(v || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const SalesReturns = ({ setLoader }) => {
  const { headers, userRole, userDesignationSlug } = useContext(AuthContext);
  const allowed = canViewSalesReturns(userRole, userDesignationSlug);
  const stickyRef = useStickyScroll(67);
  const customStyles = useMemo(() => TableStyles(), []);

  const [apiData, setApiData] = useState([]);
  const [searchData, setSearchData] = useState("");
  const [dateVal, setDateVal] = useState({ start: "", end: "" });
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const getApiData = useCallback(async () => {
    try {
      setLoader(true);
      const res = await ApiConfig.get("/salesReturns", { headers });
      setApiData(res.data?.data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoader(false);
    }
  }, [headers, setLoader]);

  useEffect(() => {
    if (allowed) getApiData();
  }, [getApiData, allowed]);

  const filteredData = useMemo(() => {
    const q = searchData.toLowerCase().trim();
    return apiData.filter((r) => {
      if (q) {
        const haystack = [
          r.return_no,
          r.invoice_no,
          r.customer?.customer_name,
          r.customer?.customer_id,
          r.employee?.name,
          r.note,
          ...(r.items || []).map((i) => i.product?.name),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (dateVal.start && dateVal.end) {
        const d = String(r.return_date || "").slice(0, 10);
        if (d < dateVal.start || d > dateVal.end) return false;
      }
      return true;
    });
  }, [apiData, searchData, dateVal]);

  const totalReturned = useMemo(
    () => filteredData.reduce((sum, r) => sum + Number(r.return_amount || 0), 0),
    [filteredData]
  );

  const columns = [
    {
      name: "Sl No",
      width: "68px",
      selector: (_, index) => (currentPage - 1) * perPage + (index + 1),
    },
    {
      name: "Return no",
      width: "120px",
      sortable: true,
      selector: (row) => row.return_no,
    },
    {
      name: "Date",
      width: "110px",
      sortable: true,
      selector: (row) => String(row.return_date || "").slice(0, 10),
    },
    {
      name: "Invoice",
      width: "120px",
      cell: (row) =>
        row.invoice_id ? (
          <Link to={`/sales?id=${row.invoice_id}`} className="text-blue-600 hover:underline">
            {row.invoice_no}
          </Link>
        ) : (
          <span title="Invoice deleted">{row.invoice_no || "-"}</span>
        ),
    },
    {
      name: "Customer",
      grow: 2,
      style: { justifyContent: "flex-start" },
      cell: (row) => (
        <div className="py-1 text-left">
          <div className="font-semibold">{row.customer?.customer_name || "-"}</div>
          <div className="text-xs text-slate-500">Officer: {row.employee?.name || "-"}</div>
        </div>
      ),
    },
    {
      name: "Returned products",
      grow: 3,
      style: { justifyContent: "flex-start" },
      cell: (row) => (
        <ol className="py-1 text-left">
          {(row.items || []).map((i) => (
            <li key={i.id} className="my-1">
              <strong>
                {i.product?.name}
                {i.product?.pack_size ? `-${i.product.pack_size}` : ""}
              </strong>
              <div className="text-[0.82rem]">
                Qty: {i.quantity}
                {i.bonus_qty > 0 ? `, Bonus: ${i.bonus_qty}` : ""} @ {i.unit_price}{" "}
                <span
                  className={`ml-1 px-1.5 rounded text-[0.72rem] font-semibold ${
                    i.condition === "damaged" ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
                  }`}
                >
                  {i.condition === "damaged" ? "Damaged" : "To stock"}
                </span>
              </div>
            </li>
          ))}
        </ol>
      ),
    },
    {
      name: "Invoice total",
      width: "150px",
      cell: (row) => (
        <div className="text-[0.82rem]">
          <div className="line-through text-slate-400">{money(row.grand_total_before)}</div>
          <div className="font-semibold">{money(row.grand_total_after)}</div>
        </div>
      ),
    },
    {
      name: "Return amount",
      width: "130px",
      sortable: true,
      selector: (row) => Number(row.return_amount || 0),
      cell: (row) => <span className="font-bold text-orange-600">{money(row.return_amount)}</span>,
    },
    {
      name: "By / Note",
      grow: 1.5,
      cell: (row) => (
        <div className="text-[0.82rem] py-1">
          <div>{row.creator?.employee?.name || row.creator?.email || "-"}</div>
          {row.note && <div className="text-slate-500 italic">{row.note}</div>}
        </div>
      ),
    },
  ];

  if (!allowed) {
    return <Navigate to="/not-found" replace />;
  }

  return (
    <HelmetProvider>
      <Helmet>
        <title>Sales returns</title>
        <meta name="description" content="Agrovet software" />
      </Helmet>

      <div className="content animated fadeInDown">
        <h1 className="page-title">Sales returns</h1>

        <div
          ref={stickyRef}
          className="sticky top-[67px] z-50 flex flex-wrap justify-between items-center gap-2 mb-2"
        >
          <div className="searchInput">
            <input
              type="text"
              placeholder="Search return, invoice, customer, product"
              value={searchData}
              onChange={(e) => setSearchData(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <input
              type="date"
              className="border border-gray-300 rounded px-2 py-1"
              value={dateVal.start}
              onChange={(e) => setDateVal((p) => ({ ...p, start: e.target.value }))}
            />
            <span>to</span>
            <input
              type="date"
              className="border border-gray-300 rounded px-2 py-1"
              value={dateVal.end}
              onChange={(e) => setDateVal((p) => ({ ...p, end: e.target.value }))}
            />
            {(dateVal.start || dateVal.end || searchData) && (
              <button
                type="button"
                className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200"
                onClick={() => {
                  setDateVal({ start: "", end: "" });
                  setSearchData("");
                }}
              >
                Reset
              </button>
            )}
            <span className="font-semibold">
              Total returned: <span className="text-orange-600">{money(totalReturned)}</span>
            </span>
          </div>
        </div>

        <p className="text-xs text-slate-500 mb-2">
          To make a return, open <Link to="/sales" className="text-blue-600 hover:underline">Invoices</Link> and
          click the orange return icon on the invoice.
        </p>

        <DataTable
          columns={columns}
          data={filteredData}
          customStyles={customStyles}
          pagination
          paginationRowsPerPageOptions={rowPerPage}
          onChangePage={(page) => setCurrentPage(page)}
          onChangeRowsPerPage={(newPerPage, page) => {
            setPerPage(newPerPage);
            setCurrentPage(page);
          }}
          persistTableHead
        />
      </div>
    </HelmetProvider>
  );
};

export default SalesReturns;
