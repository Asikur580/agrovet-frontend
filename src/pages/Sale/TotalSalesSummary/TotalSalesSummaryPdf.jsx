/* eslint-disable react/prop-types */
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from "@react-pdf/renderer";
import DMSansRegular from "../../../assets/fonts/DM_Sans/DMSans-Regular.ttf";
import DMSansSemiBold from "../../../assets/fonts/DM_Sans/DMSans-SemiBold.ttf";
import Kalpurush from "../../../assets/fonts/kalpurush.ttf";

Font.register({
  family: "DMSans",
  fonts: [
    { src: DMSansRegular, fontWeight: "normal" },
    { src: DMSansSemiBold, fontWeight: "bold" },
  ],
});
Font.register({ family: "Kalpurush", src: Kalpurush });

const styles = StyleSheet.create({
  page: {
    fontFamily: "DMSans",
    fontSize: 9,
    color: "#0f172a",
    backgroundColor: "#ffffff",
    paddingTop: 26,
    paddingBottom: 34,
    paddingHorizontal: 26,
  },
  header: {
    borderBottomWidth: 1.5,
    borderBottomColor: "#1e3a8a",
    paddingBottom: 8,
    marginBottom: 12,
    textAlign: "center",
  },
  companyName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1e3a8a",
    letterSpacing: 0.4,
  },
  reportTitle: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#0f172a",
    marginTop: 3,
  },
  metaText: {
    fontSize: 8,
    color: "#475569",
    marginTop: 3,
  },
  summaryGrid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  summaryBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 4,
    backgroundColor: "#f8fafc",
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  summaryBoxTotal: {
    borderLeftWidth: 3,
    borderLeftColor: "#2563eb",
  },
  summaryBoxCash: {
    borderLeftWidth: 3,
    borderLeftColor: "#059669",
  },
  summaryBoxCredit: {
    borderLeftWidth: 3,
    borderLeftColor: "#d97706",
  },
  summaryLabel: {
    fontSize: 7.5,
    fontWeight: "bold",
    color: "#64748b",
    textTransform: "uppercase",
  },
  summaryValue: {
    fontSize: 10.5,
    fontWeight: "bold",
    color: "#0f172a",
    marginTop: 2,
  },
  summarySub: {
    fontSize: 7,
    color: "#475569",
    marginTop: 2,
  },
  table: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: "#1e3a8a",
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#1e3a8a",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.75,
    borderBottomColor: "#e2e8f0",
    fontSize: 8,
  },
  tableRowAlt: {
    backgroundColor: "#f8fafc",
  },
  tableFooterRow: {
    flexDirection: "row",
    backgroundColor: "#fef3c7",
    borderTopWidth: 1.5,
    borderTopColor: "#d97706",
    fontWeight: "bold",
    fontSize: 8.5,
  },
  cell: {
    paddingVertical: 5,
    paddingHorizontal: 5,
    borderRightWidth: 0.5,
    borderRightColor: "#e2e8f0",
    justifyContent: "center",
  },
  cellLast: {
    borderRightWidth: 0,
  },
  colSl: { width: "6%", textAlign: "center" },
  colEmployee: { width: "30%" },
  colCash: { width: "18%", textAlign: "right" },
  colCredit: { width: "18%", textAlign: "right" },
  colTotal: { width: "18%", textAlign: "right" },
  colInv: { width: "10%", textAlign: "center" },
  colFooterLabel: { width: "36%", textAlign: "right" },
  empName: {
    fontWeight: "bold",
    color: "#0f172a",
  },
  empMeta: {
    fontSize: 7,
    color: "#64748b",
    marginTop: 1,
  },
  subCount: {
    fontSize: 6.8,
    color: "#64748b",
    marginTop: 1,
  },
  footerNote: {
    position: "absolute",
    bottom: 14,
    left: 26,
    right: 26,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: "#64748b",
    borderTopWidth: 0.5,
    borderTopColor: "#e2e8f0",
    paddingTop: 5,
  },
});

const hasBangla = (str) => /[\u0980-\u09FF]/.test(String(str || ""));

const formatCurrency = (num) =>
  "Tk " +
  Number(num || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatNumber = (num) => Number(num || 0).toLocaleString("en-IN");

const TotalSalesSummaryPdfDocument = ({
  periodLabel,
  officerLabel,
  generatedAt,
  summary,
  employees,
  totals,
}) => (
  <Document title={`Total Sales Summary - ${periodLabel}`}>
    <Page size="A4" style={styles.page}>
      <View style={styles.header} fixed>
        <Text style={styles.companyName}>RADIANT AGROVET</Text>
        <Text style={styles.reportTitle}>
          Total Sales &amp; Employee-Wise Summary
        </Text>
        <Text style={styles.metaText}>
          Period: {periodLabel}
          {officerLabel ? `  |  ${officerLabel}` : ""}  |  Generated: {generatedAt}
        </Text>
      </View>

      <View style={styles.summaryGrid}>
        <View style={[styles.summaryBox, styles.summaryBoxTotal]}>
          <Text style={styles.summaryLabel}>Total Sales</Text>
          <Text style={styles.summaryValue}>
            {formatCurrency(summary?.total_sales)}
          </Text>
          <Text style={styles.summarySub}>
            {formatNumber(summary?.total_invoices)} Invoices •{" "}
            {formatNumber(summary?.active_selling_employees)} Active Sellers
          </Text>
        </View>

        <View style={[styles.summaryBox, styles.summaryBoxCash]}>
          <Text style={styles.summaryLabel}>Cash Sales</Text>
          <Text style={styles.summaryValue}>
            {formatCurrency(summary?.cash_sales)}
          </Text>
          <Text style={styles.summarySub}>
            {summary?.cash_percentage || 0}% •{" "}
            {formatNumber(summary?.cash_invoices)} Cash Inv.
          </Text>
        </View>

        <View style={[styles.summaryBox, styles.summaryBoxCredit]}>
          <Text style={styles.summaryLabel}>Credit Sales</Text>
          <Text style={styles.summaryValue}>
            {formatCurrency(summary?.credit_sales)}
          </Text>
          <Text style={styles.summarySub}>
            {summary?.credit_percentage || 0}% •{" "}
            {formatNumber(summary?.credit_invoices)} Credit Inv.
          </Text>
        </View>
      </View>

      <View style={styles.table}>
        <View style={styles.tableHeaderRow} fixed>
          <Text style={[styles.cell, styles.colSl]}>SL</Text>
          <Text style={[styles.cell, styles.colEmployee]}>Employee</Text>
          <Text style={[styles.cell, styles.colCash]}>Cash Sales</Text>
          <Text style={[styles.cell, styles.colCredit]}>Credit Sales</Text>
          <Text style={[styles.cell, styles.colTotal]}>Total Sales</Text>
          <Text style={[styles.cell, styles.cellLast, styles.colInv]}>
            Invoices
          </Text>
        </View>

        {employees.map((emp, idx) => {
          const empMeta = [emp.employee_code, emp.designation, emp.territory]
            .filter(Boolean)
            .join(" • ");
          const useKalpurush =
            hasBangla(emp.employee_name) || hasBangla(empMeta);

          return (
            <View
              key={emp.employee_id || idx}
              style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowAlt : null]}
              wrap={false}
            >
              <Text style={[styles.cell, styles.colSl]}>{idx + 1}</Text>
              <View style={[styles.cell, styles.colEmployee]}>
                <Text
                  style={[
                    styles.empName,
                    useKalpurush ? { fontFamily: "Kalpurush" } : null,
                  ]}
                >
                  {emp.employee_name || ""}
                </Text>
                {empMeta ? (
                  <Text
                    style={[
                      styles.empMeta,
                      useKalpurush ? { fontFamily: "Kalpurush" } : null,
                    ]}
                  >
                    {empMeta}
                  </Text>
                ) : null}
              </View>
              <View style={[styles.cell, styles.colCash]}>
                <Text>{formatCurrency(emp.cash_sales)}</Text>
                <Text style={styles.subCount}>
                  {formatNumber(emp.cash_invoices)} inv
                </Text>
              </View>
              <View style={[styles.cell, styles.colCredit]}>
                <Text>{formatCurrency(emp.credit_sales)}</Text>
                <Text style={styles.subCount}>
                  {formatNumber(emp.credit_invoices)} inv
                </Text>
              </View>
              <Text style={[styles.cell, styles.colTotal, { fontWeight: "bold" }]}>
                {formatCurrency(emp.total_sales)}
              </Text>
              <Text style={[styles.cell, styles.cellLast, styles.colInv]}>
                {formatNumber(emp.total_invoices)}
              </Text>
            </View>
          );
        })}

        <View style={styles.tableFooterRow} wrap={false}>
          <Text style={[styles.cell, styles.colFooterLabel]}>
            Grand Total ({employees.length} Employees):
          </Text>
          <Text style={[styles.cell, styles.colCash]}>
            {formatCurrency(totals?.cash_sales)}
          </Text>
          <Text style={[styles.cell, styles.colCredit]}>
            {formatCurrency(totals?.credit_sales)}
          </Text>
          <Text style={[styles.cell, styles.colTotal]}>
            {formatCurrency(totals?.total_sales)}
          </Text>
          <Text style={[styles.cell, styles.cellLast, styles.colInv]}>
            {formatNumber(totals?.total_invoices)}
          </Text>
        </View>
      </View>

      <View style={styles.footerNote} fixed>
        <Text>Radiant Agrovet Management System</Text>
        <Text
          render={({ pageNumber, totalPages }) =>
            `Page ${pageNumber} of ${totalPages}`
          }
        />
      </View>
    </Page>
  </Document>
);

export default TotalSalesSummaryPdfDocument;
