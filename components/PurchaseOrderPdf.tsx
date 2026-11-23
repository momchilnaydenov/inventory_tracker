"use client";

import { useState } from "react";
import { SecondaryButton } from "./ui";

type PdfItem = {
  name: string;
  quantity: number;
  unit: string;
  price: number;
};

type PdfProps = {
  supplierName: string;
  date: string;
  items: PdfItem[];
  businessName: string;
};

// IMPORTANT: this file must NOT import "@react-pdf/renderer" at the top level.
// The library is heavy (fontkit, yoga-layout, wasm) and is only loaded when the
// user clicks the button, so the page itself never depends on it to render.
async function buildPdfBlob({ supplierName, date, items, businessName }: PdfProps): Promise<Blob> {
  const React = await import("react");
  const { Document, Page, Text, View, StyleSheet, pdf } = await import("@react-pdf/renderer");
  const h = React.createElement;

  const styles = StyleSheet.create({
    page: { padding: 30, fontFamily: "Helvetica", fontSize: 10, color: "#2B2621" },
    header: {
      marginBottom: 20,
      borderBottomWidth: 1,
      borderBottomColor: "#E8E1D6",
      borderBottomStyle: "solid",
      paddingBottom: 10,
    },
    title: { fontSize: 18, fontWeight: "bold", color: "#C1633B" },
    subtitle: { fontSize: 9, color: "#736A5E", marginTop: 3 },
    table: { width: "100%", marginTop: 15 },
    tableHeader: {
      flexDirection: "row",
      backgroundColor: "#FAF7F2",
      borderBottomWidth: 1,
      borderBottomColor: "#E8E1D6",
      borderBottomStyle: "solid",
      padding: 6,
      fontWeight: "bold",
    },
    tableRow: {
      flexDirection: "row",
      borderBottomWidth: 1,
      borderBottomColor: "#F5F0E6",
      borderBottomStyle: "solid",
      padding: 6,
    },
    col1: { width: "40%" },
    col2: { width: "20%", textAlign: "right" },
    col3: { width: "20%", textAlign: "right" },
    col4: { width: "20%", textAlign: "right" },
    total: {
      marginTop: 15,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: "#E8E1D6",
      borderTopStyle: "solid",
      textAlign: "right",
      fontSize: 12,
      fontWeight: "bold",
      color: "#C1633B",
    },
    footer: { marginTop: 30, fontSize: 8, color: "#736A5E", textAlign: "center" },
  });

  const total = items.reduce((s, i) => s + i.quantity * i.price, 0);

  const doc = h(
    Document,
    null,
    h(
      Page,
      { size: "A4", style: styles.page },
      h(
        View,
        { style: styles.header },
        h(Text, { style: styles.title }, "ПОРЪЧКА ЗА ДОСТАВКА"),
        h(Text, { style: styles.subtitle }, `Ресторант: ${businessName}`),
        h(Text, { style: styles.subtitle }, `Доставчик: ${supplierName}`),
        h(Text, { style: styles.subtitle }, `Дата: ${date}`)
      ),
      h(
        View,
        { style: styles.table },
        h(
          View,
          { style: styles.tableHeader },
          h(Text, { style: styles.col1 }, "Артикул"),
          h(Text, { style: styles.col2 }, "Количество"),
          h(Text, { style: styles.col3 }, "Ед. цена (лв)"),
          h(Text, { style: styles.col4 }, "Общо (лв)")
        ),
        ...items.map((item, idx) =>
          h(
            View,
            { key: idx, style: styles.tableRow },
            h(Text, { style: styles.col1 }, item.name),
            h(Text, { style: styles.col2 }, `${item.quantity.toFixed(1)} ${item.unit}`),
            h(Text, { style: styles.col3 }, item.price > 0 ? item.price.toFixed(2) : "-"),
            h(
              Text,
              { style: styles.col4 },
              item.price > 0 ? (item.quantity * item.price).toFixed(2) : "-"
            )
          )
        )
      ),
      total > 0
        ? h(Text, { style: styles.total }, `Ориентировъчна сума: ${total.toFixed(2)} лв`)
        : null,
      h(
        View,
        { style: styles.footer },
        h(Text, null, "Генерирано автоматично от StockLine Inventory Assistant")
      )
    )
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return pdf(doc as any).toBlob();
}

export function PdfDownloadButton(props: PdfProps) {
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    if (loading) return;
    setLoading(true);
    try {
      const blob = await buildPdfBlob(props);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `poruchka_${props.supplierName.toLowerCase().replace(/\s+/g, "_")}_${props.date}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      console.error("PDF generation failed", err);
      alert("Грешка при генериране на PDF");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SecondaryButton type="button" onClick={handleClick} className="text-xs py-1 px-3">
      {loading ? "Генериране PDF..." : "📄 Свали PDF"}
    </SecondaryButton>
  );
}
