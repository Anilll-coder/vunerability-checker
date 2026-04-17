import { useState } from 'react'
import { FileText, Loader2 } from 'lucide-react'
import { PORT_SERVICES } from '../lib/portServices'

// ── Color tokens ──────────────────────────────────────────────────────────────
const C = {
  bg:        [13,  17,  23 ],  // #0d1117
  surface:   [22,  27,  34 ],  // #161b22
  border:    [33,  38,  45 ],  // #21262d
  muted:     [72,  79,  88 ],  // #484f58
  subtle:    [139, 148, 158],  // #8b949e
  text:      [230, 237, 243],  // #e6edf3
  blue:      [88,  166, 255],  // #58a6ff
  blueLight: [121, 192, 255],  // #79c0ff
  purple:    [163, 113, 247],  // #a371f7
  red:       [248, 81,  73 ],  // #f85149
  yellow:    [210, 153, 34 ],  // #d29922
  green:     [63,  185, 80 ],  // #3fb950
}
const RISK_RGB = { High: C.red, Medium: C.yellow, Low: C.green }

// ── Helpers ───────────────────────────────────────────────────────────────────
const svc = (port) => PORT_SERVICES[Number(port)]?.name ?? String(port)
const clamp = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s
const blend = (color, alpha, bg = C.bg) => color.map((c, i) => Math.round(c * (alpha / 255) + bg[i] * (1 - (alpha / 255))))

function pageBackground(doc, W) {
  doc.setFillColor(...C.bg)
  doc.rect(0, 0, W, 297, 'F')
}

function topAccent(doc, W, color = C.blue) {
  doc.setFillColor(...color)
  doc.rect(0, 0, W, 2, 'F')
}

function sectionHeader(doc, title, subtitle, W, MARGIN) {
  doc.setFontSize(16)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...C.text)
  doc.text(title, MARGIN, 26)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...C.muted)
  doc.text(subtitle, MARGIN, 33)
  doc.setDrawColor(...C.border)
  doc.setLineWidth(0.2)
  doc.line(MARGIN, 37, W - MARGIN, 37)
}

function pageFooter(doc, pageNum, totalPages, W, domain, date) {
  const y = 290
  doc.setDrawColor(...C.border)
  doc.setLineWidth(0.2)
  doc.line(18, y - 4, W - 18, y - 4)
  doc.setFontSize(6.5)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...C.muted)
  doc.text('CONFIDENTIAL  ·  EXPOSUREIQ ATTACK SURFACE REPORT', 18, y)
  doc.text(`${domain}  ·  ${date}`, W / 2, y, { align: 'center' })
  doc.text(`${pageNum} / ${totalPages}`, W - 18, y, { align: 'right' })
}

function chip(doc, label, x, y, color) {
  const [r, g, b] = color
  const labelW = doc.getTextWidth(label) + 6
  doc.setFillColor(...blend([r, g, b], 25))
  doc.roundedRect(x, y - 4, labelW, 6, 1, 1, 'F')
  doc.setDrawColor(...blend([r, g, b], 80))
  doc.setLineWidth(0.18)
  doc.roundedRect(x, y - 4, labelW, 6, 1, 1, 'D')
  doc.setFontSize(6.5)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(r, g, b)
  doc.text(label, x + 3, y)
  return x + labelW + 3
}

function metaKV(doc, key, value, x, y, valueColor = C.blueLight) {
  doc.setFontSize(7)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...C.muted)
  doc.text(key, x, y)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...valueColor)
  doc.text(String(value), x + doc.getTextWidth(key) + 2, y)
}

// ── Main generator ─────────────────────────────────────────────────────────────
export default function ReportExporter({ scan }) {
  const [loading, setLoading] = useState(false)

  const generate = async () => {
    if (!scan) return
    setLoading(true)
    try {
      const jspdfModule = await import('jspdf')
      const jsPDF = jspdfModule.default?.jsPDF || jspdfModule.jsPDF || jspdfModule.default || jspdfModule

      const W = 210, MARGIN = 16, CW = W - MARGIN * 2
      const r = scan.results ?? {}
      const subdomains = r.subdomains ?? []
      const rc = r.riskCounts ?? { High: 0, Medium: 0, Low: 0 }
      const domain = scan.domain ?? 'Unknown'
      const now = new Date()
      const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
      const highRisk = subdomains.filter(s => s.risk?.score === 'High')
      const medRisk  = subdomains.filter(s => s.risk?.score === 'Medium')
      const total    = subdomains.length || 1
      const breachCount = r.hibp?.breachCount ?? 0
      const breachAccounts = r.hibp?.accounts ? Object.keys(r.hibp.accounts) : []

      // Count total pages so we can print "x / total" in footers
      // Page sequence: 1=Cover, 2=Executive Summary, 3=Risk Analytics, 4+=Inventory, last=Critical Findings
      const inventoryRows = subdomains.length
      const rowH = 8.5
      const firstPageRows = Math.floor((262 - 48) / rowH)
      const contPageRows  = Math.floor((270 - 20) / rowH)
      const inventoryPages = inventoryRows <= firstPageRows
        ? 1
        : 1 + Math.ceil((inventoryRows - firstPageRows) / contPageRows)
      const hasFindings = highRisk.length > 0
      const TOTAL_PAGES = 3 + inventoryPages + (hasFindings ? 1 : 0)

      const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
      let pageNum = 0

      // ─────────────────────────────────────────────────────────────────────────
      // PAGE 1 — COVER
      // ─────────────────────────────────────────────────────────────────────────
      pageNum++
      pageBackground(doc, W)

      // Left sidebar gradient strip
      doc.setFillColor(...blend(C.blue, 15))
      doc.rect(0, 0, 6, 297, 'F')
      doc.setFillColor(...C.blue)
      doc.rect(0, 0, 6, 80, 'F')

      // Top-right logo area
      doc.setFontSize(8)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...C.blue)
      doc.text('EXPOSUREIQ', W - MARGIN, 18, { align: 'right' })
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(6.5)
      doc.setTextColor(...C.muted)
      doc.text('Attack Surface Intelligence Platform', W - MARGIN, 23, { align: 'right' })

      // Large scan ID watermark
      doc.setFontSize(7)
      doc.setTextColor(...C.border)
      doc.text(`SCAN ID  ${scan.scanId ?? '—'}`, MARGIN + 8, 18)

      // Hero section
      doc.setFontSize(7)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...C.blue)
      doc.text('▲  ATTACK SURFACE INTELLIGENCE REPORT', MARGIN + 8, 64)

      const domainFontSize = domain.length > 28 ? 22 : domain.length > 18 ? 26 : 32
      doc.setFontSize(domainFontSize)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...C.text)
      doc.text(domain, MARGIN + 8, 82)

      doc.setFontSize(11)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(...C.subtle)
      doc.text('Comprehensive OSINT Security Assessment', MARGIN + 8, 92)

      doc.setFontSize(7.5)
      doc.setTextColor(...C.muted)
      doc.text(`Generated  ${dateStr}  at  ${timeStr}`, MARGIN + 8, 99)

      // ── 4 KPI Cards ────────────────────────────────────────────────────────
      const cardY = 118
      const cardW = 43
      const cardH = 36
      const cards = [
        { label: 'TOTAL ASSETS',  value: r.resolvedSubdomains ?? 0, color: C.blue,   sub: 'resolved endpoints' },
        { label: 'CRITICAL',      value: rc.High ?? 0,              color: C.red,    sub: 'high-risk assets' },
        { label: 'MEDIUM RISK',   value: rc.Medium ?? 0,            color: C.yellow, sub: 'flagged endpoints' },
        { label: 'BREACHES',      value: breachCount || '—',        color: C.purple, sub: 'data exposures' },
      ]
      cards.forEach((card, i) => {
        const cx = MARGIN + 8 + i * (cardW + 3)
        const [cr, cg, cb] = card.color
        // Card bg
        doc.setFillColor(...blend([cr, cg, cb], 8))
        doc.roundedRect(cx, cardY, cardW, cardH, 2.5, 2.5, 'F')
        // Card border
        doc.setDrawColor(...blend([cr, cg, cb], 60))
        doc.setLineWidth(0.25)
        doc.roundedRect(cx, cardY, cardW, cardH, 2.5, 2.5, 'D')
        // Top accent strip
        doc.setFillColor(cr, cg, cb)
        doc.rect(cx, cardY, cardW, 1.2, 'F')
        // Value
        doc.setFontSize(24)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(cr, cg, cb)
        doc.text(String(card.value), cx + cardW / 2, cardY + 18, { align: 'center' })
        // Label
        doc.setFontSize(6.5)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(...blend([cr, cg, cb], 200))
        doc.text(card.label, cx + cardW / 2, cardY + 25, { align: 'center' })
        // Sub label
        doc.setFontSize(6)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(...C.muted)
        doc.text(card.sub, cx + cardW / 2, cardY + 31, { align: 'center' })
      })

      // ── Risk posture gauge ─────────────────────────────────────────────────
      const gaugeY = cardY + 46
      doc.setFontSize(7)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...C.subtle)
      doc.text('RISK POSTURE', MARGIN + 8, gaugeY)

      const gx = MARGIN + 8, gw = CW - 8
      // background track
      doc.setFillColor(...C.border)
      doc.roundedRect(gx, gaugeY + 3, gw, 5, 2, 2, 'F')
      // segments
      const hW = rc.High   / total * gw
      const mW = rc.Medium / total * gw
      const lW = rc.Low    / total * gw
      if (hW > 0) { doc.setFillColor(...C.red);    doc.roundedRect(gx,          gaugeY + 3, hW, 5, 2, 2, 'F') }
      if (mW > 0) { doc.setFillColor(...C.yellow); doc.roundedRect(gx + hW,     gaugeY + 3, mW, 5, 2, 2, 'F') }
      if (lW > 0) { doc.setFillColor(...C.green);  doc.roundedRect(gx + hW + mW,gaugeY + 3, lW, 5, 2, 2, 'F') }

      // legend
      const legendItems = [
        { label: `High ${rc.High}`, color: C.red },
        { label: `Medium ${rc.Medium}`, color: C.yellow },
        { label: `Low ${rc.Low}`, color: C.green },
      ]
      let lx = gx
      legendItems.forEach(li => {
        doc.setFillColor(...li.color)
        doc.circle(lx + 2, gaugeY + 14, 1.2, 'F')
        doc.setFontSize(7)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(...C.subtle)
        doc.text(li.label, lx + 5, gaugeY + 14.5)
        lx += 32
      })

      // ── Data sources ───────────────────────────────────────────────────────
      const dsY = gaugeY + 26
      doc.setDrawColor(...C.border)
      doc.setLineWidth(0.2)
      doc.line(MARGIN + 8, dsY, W - MARGIN, dsY)
      doc.setFontSize(6.5)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(...C.muted)
      doc.text('Data sources:  crt.sh  ·  Shodan  ·  HaveIBeenPwned  ·  DNS Resolution', MARGIN + 8, dsY + 5)
      doc.text('This document is generated for defensive security purposes only. Handle as CONFIDENTIAL.', MARGIN + 8, dsY + 10)

      pageFooter(doc, pageNum, TOTAL_PAGES, W, domain, dateStr)

      // ─────────────────────────────────────────────────────────────────────────
      // PAGE 2 — EXECUTIVE SUMMARY
      // ─────────────────────────────────────────────────────────────────────────
      doc.addPage(); pageNum++
      pageBackground(doc, W)
      topAccent(doc, W)
      sectionHeader(doc, 'Executive Summary', `${domain}  ·  Automated OSINT Assessment`, W, MARGIN)

      let ey = 48

      // Narrative block
      const narrative = buildNarrative(domain, r, rc, subdomains, highRisk, breachCount)
      doc.setFontSize(8.5)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(...C.subtle)
      const lines = doc.splitTextToSize(narrative, CW)
      doc.text(lines, MARGIN, ey)
      ey += lines.length * 5 + 8

      // ── Key Findings boxes ─────────────────────────────────────────────────
      doc.setFontSize(8)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...C.text)
      doc.text('KEY FINDINGS', MARGIN, ey); ey += 6
      doc.setDrawColor(...C.border); doc.setLineWidth(0.2)
      doc.line(MARGIN, ey, W - MARGIN, ey); ey += 6

      const findings = buildFindings(domain, r, rc, subdomains, highRisk, breachCount)
      findings.forEach(f => {
        if (ey > 258) return
        const [fr, fg, fb] = f.color
        doc.setFillColor(...blend([fr, fg, fb], 8))
        doc.roundedRect(MARGIN, ey, CW, 14, 2, 2, 'F')
        doc.setFillColor(fr, fg, fb)
        doc.rect(MARGIN, ey, 2.5, 14, 'F')
        doc.setFontSize(7.5)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(fr, fg, fb)
        doc.text(f.title, MARGIN + 6, ey + 5.5)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(...C.subtle)
        doc.setFontSize(7)
        const flines = doc.splitTextToSize(f.body, CW - 10)
        doc.text(flines[0] ?? '', MARGIN + 6, ey + 10.5)
        ey += 18
      })

      // ── Scan metadata table ──────────────────────────────────────────────
      if (ey < 245) {
        ey += 4
        doc.setFontSize(8)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(...C.text)
        doc.text('SCAN METADATA', MARGIN, ey); ey += 6
        doc.setDrawColor(...C.border); doc.line(MARGIN, ey, W - MARGIN, ey); ey += 5

        const meta = [
          ['Target Domain', domain],
          ['Scan Date', `${dateStr} ${timeStr}`],
          ['Total Subdomains Found', String(r.totalSubdomains ?? subdomains.length)],
          ['Successfully Resolved', String(r.resolvedSubdomains ?? subdomains.length)],
          ['Unique IPs Discovered', String((r.uniqueIPs ?? []).length)],
          ['Breach Records', breachCount > 0 ? `${breachCount} found` : 'None found'],
          ['Shodan Intelligence', r.shodan && Object.keys(r.shodan).length > 0 ? 'Available' : 'Not available (API key required)'],
        ]
        meta.forEach(([k, v]) => {
          if (ey > 270) return
          metaKV(doc, k + ':', v, MARGIN, ey, C.blueLight)
          ey += 7
        })
      }

      pageFooter(doc, pageNum, TOTAL_PAGES, W, domain, dateStr)

      // ─────────────────────────────────────────────────────────────────────────
      // PAGE 3 — RISK ANALYTICS + BREACH INTEL
      // ─────────────────────────────────────────────────────────────────────────
      doc.addPage(); pageNum++
      pageBackground(doc, W)
      topAccent(doc, W)
      sectionHeader(doc, 'Risk Analytics', `${domain}  ·  Breach & Exposure Intelligence`, W, MARGIN)

      let ry = 46

      // ── Risk breakdown visual ──────────────────────────────────────────────
      doc.setFontSize(7.5)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...C.subtle)
      doc.text('RISK DISTRIBUTION BY ASSET', MARGIN, ry); ry += 6

      ;['High', 'Medium', 'Low'].forEach((level) => {
        const count = rc[level] ?? 0
        const pct   = count / total
        const barW  = Math.max(pct * (CW * 0.68), count > 0 ? 2 : 0)
        const [lr, lg, lb] = RISK_RGB[level]

        // Left label
        doc.setFontSize(7.5)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(lr, lg, lb)
        doc.text(level, MARGIN, ry + 5)

        // Count
        doc.setFontSize(7)
        doc.setTextColor(...C.subtle)
        doc.text(`${count} asset${count !== 1 ? 's' : ''}`, MARGIN + 22, ry + 5)

        // Bar track
        const bx = MARGIN + 56
        doc.setFillColor(...C.border)
        doc.roundedRect(bx, ry, CW * 0.68, 7, 1.8, 1.8, 'F')
        if (count > 0) {
          doc.setFillColor(lr, lg, lb, 200)
          doc.roundedRect(bx, ry, barW, 7, 1.8, 1.8, 'F')
        }

        // Percent label
        doc.setFontSize(7)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(lr, lg, lb)
        doc.text(`${Math.round(pct * 100)}%`, bx + CW * 0.68 + 4, ry + 5)

        ry += 13
      })
      ry += 6

      // ── Top exposed ports ─────────────────────────────────────────────────
      const portFreq = {}
      subdomains.forEach(s => (s.ports ?? []).forEach(p => { portFreq[p] = (portFreq[p] || 0) + 1 }))
      const topPorts = Object.entries(portFreq).sort((a, b) => b[1] - a[1]).slice(0, 8)

      if (topPorts.length > 0) {
        doc.setFontSize(7.5)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(...C.subtle)
        doc.text('TOP EXPOSED PORTS & SERVICES', MARGIN, ry); ry += 6

        doc.setFillColor(...C.surface)
        doc.roundedRect(MARGIN, ry, CW, topPorts.length * 8 + 6, 2, 2, 'F')
        let py = ry + 6
        topPorts.forEach(([port, cnt]) => {
          const info  = PORT_SERVICES[Number(port)]
          const dn    = info?.danger ?? 'low'
          const color = dn === 'high' ? C.red : dn === 'med' ? C.yellow : C.green
          const name  = info?.name ?? `Port ${port}`
          doc.setFontSize(7)
          doc.setFont('helvetica', 'bold')
          doc.setTextColor(...color)
          doc.text(String(port), MARGIN + 5, py)
          doc.setFont('helvetica', 'normal')
          doc.setTextColor(...C.subtle)
          doc.text(name, MARGIN + 22, py)
          doc.text(`${cnt} host${cnt > 1 ? 's' : ''}`, MARGIN + 80, py)
          chip(doc, dn.toUpperCase(), MARGIN + 110, py, color)
          py += 8
        })
        ry += topPorts.length * 8 + 12
      }

      // ── HIBP Breach Section ───────────────────────────────────────────────
      doc.setFontSize(7.5)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(...C.subtle)
      doc.text('BREACH INTELLIGENCE  (HaveIBeenPwned)', MARGIN, ry); ry += 6

      const hibpColor = breachCount > 0 ? C.red : C.green
      const [hbr, hbg, hbb] = hibpColor
      doc.setFillColor(...blend([hbr, hbg, hbb], 10))
      doc.roundedRect(MARGIN, ry, CW, 18, 2, 2, 'F')
      doc.setDrawColor(...blend([hbr, hbg, hbb], 70))
      doc.setLineWidth(0.2)
      doc.roundedRect(MARGIN, ry, CW, 18, 2, 2, 'D')
      doc.setFillColor(hbr, hbg, hbb)
      doc.rect(MARGIN, ry, 2.5, 18, 'F')

      doc.setFontSize(9)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(hbr, hbg, hbb)
      const hibpText = breachCount > 0
        ? `${breachCount} breach record${breachCount > 1 ? 's' : ''} linked to ${domain}`
        : `No known breach records found for ${domain}`
      doc.text(hibpText, MARGIN + 6, ry + 8)
      doc.setFontSize(7)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(...C.subtle)
      const hibpSub = breachCount > 0
        ? 'Employee or customer credentials may be available on dark-web markets. Enforce password resets.'
        : 'Domain has not appeared in known public credential dumps at the time of this scan.'
      doc.text(hibpSub, MARGIN + 6, ry + 14)
      ry += 24

      // Breach account list
      if (breachAccounts.length > 0) {
        doc.setFontSize(7)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(...C.subtle)
        doc.text('AFFECTED ACCOUNTS (sample)', MARGIN, ry); ry += 5
        const cols2 = Math.min(3, breachAccounts.length)
        const colW  = CW / cols2
        breachAccounts.slice(0, 12).forEach((acct, i) => {
          if (ry > 270) return
          const cx2 = MARGIN + (i % cols2) * colW
          const cy2 = ry + Math.floor(i / cols2) * 8
          doc.setFontSize(7)
          doc.setFont('helvetica', 'normal')
          doc.setTextColor(...C.blueLight)
          doc.text('· ' + clamp(acct, 35), cx2, cy2)
        })
        ry += Math.ceil(breachAccounts.slice(0, 12).length / cols2) * 8 + 4
      }

      pageFooter(doc, pageNum, TOTAL_PAGES, W, domain, dateStr)

      // ─────────────────────────────────────────────────────────────────────────
      // PAGES 4+ — ASSET INVENTORY (paginated)
      // ─────────────────────────────────────────────────────────────────────────
      const startInventory = () => {
        doc.addPage(); pageNum++
        pageBackground(doc, W)
        topAccent(doc, W)
        sectionHeader(doc, 'Asset Inventory', `${domain}  ·  ${subdomains.length} discovered assets  ·  Section 3`, W, MARGIN)
        return 46
      }

      const drawTableHeader = (doc, y) => {
        doc.setFillColor(...C.surface)
        doc.rect(MARGIN, y - 4, CW, 8, 'F')
        doc.setFontSize(6.5)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(...C.subtle)
        doc.text('ENDPOINT', MARGIN + 1, y + 1)
        doc.text('IP ADDRESS', MARGIN + 66, y + 1)
        doc.text('OPEN PORTS  /  SERVICES', MARGIN + 102, y + 1)
        doc.text('RISK', MARGIN + 166, y + 1)
      }

      let tY = startInventory()
      drawTableHeader(doc, tY); tY += 9

      subdomains.forEach((s, idx) => {
        const rScore = s.risk?.score ?? 'Low'
        const [rr, rg, rb] = RISK_RGB[rScore] ?? C.subtle

        // Page break
        if (tY > 270) {
          pageFooter(doc, pageNum, TOTAL_PAGES, W, domain, dateStr)
          doc.addPage(); pageNum++
          pageBackground(doc, W)
          topAccent(doc, W)
          // Continuation header
          doc.setFontSize(9)
          doc.setFont('helvetica', 'bold')
          doc.setTextColor(...C.subtle)
          doc.text(`Asset Inventory (continued)  ·  ${domain}`, MARGIN, 18)
          doc.setDrawColor(...C.border); doc.line(MARGIN, 21, W - MARGIN, 21)
          tY = 28
          drawTableHeader(doc, tY); tY += 9
        }

        // Alternating row
        if (idx % 2 === 0) {
          doc.setFillColor(...blend(C.surface, 120))
          doc.rect(MARGIN, tY - 4, CW, rowH, 'F')
        }

        // Risk indicator left strip
        doc.setFillColor(rr, rg, rb)
        doc.rect(MARGIN, tY - 4, 1.5, rowH, 'F')

        // Subdomain
        doc.setFontSize(7)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(...C.blueLight)
        doc.text(clamp(s.subdomain, 34), MARGIN + 4, tY + 1)

        // IP
        doc.setTextColor(...C.subtle)
        doc.text(s.ips?.[0] ?? '—', MARGIN + 66, tY + 1)

        // Ports with service labels
        const portChips = (s.ports ?? []).slice(0, 5).map(p => `${p}/${svc(p)}`).join('  ')
        doc.setFontSize(6.5)
        doc.setTextColor(...C.muted)
        doc.text(portChips || '—', MARGIN + 102, tY + 1)

        // Risk badge
        doc.setFontSize(7)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(rr, rg, rb)
        doc.text(rScore, MARGIN + 166, tY + 1)

        // Row separator
        doc.setDrawColor(...blend(C.border, 80))
        doc.setLineWidth(0.1)
        doc.line(MARGIN, tY + 4, W - MARGIN, tY + 4)
        tY += rowH
      })

      pageFooter(doc, pageNum, TOTAL_PAGES, W, domain, dateStr)

      // ─────────────────────────────────────────────────────────────────────────
      // LAST PAGE — CRITICAL FINDINGS DETAIL
      // ─────────────────────────────────────────────────────────────────────────
      if (hasFindings) {
        doc.addPage(); pageNum++
        pageBackground(doc, W)
        topAccent(doc, W, C.red)

        doc.setFontSize(16)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(...C.text)
        doc.text('Critical Findings', MARGIN, 26)
        doc.setFontSize(8)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(...C.muted)
        doc.text(`${highRisk.length} high-risk asset${highRisk.length > 1 ? 's' : ''} requiring immediate remediation`, MARGIN, 33)
        doc.setDrawColor(...blend(C.red, 60))
        doc.setLineWidth(0.2)
        doc.line(MARGIN, 37, W - MARGIN, 37)

        let fy = 46
        highRisk.forEach((s, fi) => {
          if (fy > 252) return

          const ipStr   = (s.ips ?? []).join(', ') || '—'
          const orgStr  = s.shodan?.[0]?.org ?? ''
          const reasons = s.risk?.reasons ?? []
          const ports   = s.ports ?? []
          const cardH   = 14 + reasons.length * 6 + (ports.length > 0 ? 8 : 0)

          // Card bg
          doc.setFillColor(40, 18, 18)
          doc.roundedRect(MARGIN, fy, CW, cardH, 2.5, 2.5, 'F')
          doc.setDrawColor(...blend(C.red, 50))
          doc.setLineWidth(0.2)
          doc.roundedRect(MARGIN, fy, CW, cardH, 2.5, 2.5, 'D')
          // Left accent
          doc.setFillColor(...C.red)
          doc.rect(MARGIN, fy, 2.5, cardH, 'F')

          // Index badge
          doc.setFillColor(...C.red)
          doc.circle(MARGIN + 8, fy + 6, 3.5, 'F')
          doc.setFontSize(7)
          doc.setFont('helvetica', 'bold')
          doc.setTextColor(255, 255, 255)
          doc.text(String(fi + 1), MARGIN + 8, fy + 7.2, { align: 'center' })

          // Domain
          doc.setFontSize(8.5)
          doc.setFont('helvetica', 'bold')
          doc.setTextColor(...C.red)
          doc.text(clamp(s.subdomain, 50), MARGIN + 15, fy + 7)

          // IP / Org
          doc.setFontSize(7)
          doc.setFont('helvetica', 'normal')
          doc.setTextColor(...C.subtle)
          const ipOrg = orgStr ? `${ipStr}  ·  ${orgStr}` : ipStr
          doc.text(`IP: ${clamp(ipOrg, 60)}`, MARGIN + 15, fy + 13)

          // Port chips inline
          let cpx = MARGIN + 15 + doc.getTextWidth(`IP: ${clamp(ipOrg, 60)}`) + 6
          if (ports.length > 0) {
            ports.slice(0, 5).forEach(p => {
              const info = PORT_SERVICES[Number(p)]
              const color = info?.danger === 'high' ? C.red : info?.danger === 'med' ? C.yellow : C.green
              cpx = chip(doc, `${p}`, cpx, fy + 13, color)
            })
          }

          // Risk reasons
          let rsy = fy + 18
          reasons.forEach(reason => {
            doc.setFontSize(7)
            doc.setFont('helvetica', 'normal')
            doc.setTextColor(...C.yellow)
            doc.text('⚠  ' + clamp(reason, 90), MARGIN + 6, rsy)
            rsy += 6
          })

          fy += cardH + 5
        })

        // Remediation tip
        if (fy < 265) {
          fy += 2
          doc.setFillColor(20, 30, 20)
          doc.roundedRect(MARGIN, fy, CW, 18, 2, 2, 'F')
          doc.setFillColor(...C.green)
          doc.rect(MARGIN, fy, 2.5, 18, 'F')
          doc.setFontSize(7.5)
          doc.setFont('helvetica', 'bold')
          doc.setTextColor(...C.green)
          doc.text('RECOMMENDED NEXT STEP', MARGIN + 6, fy + 6)
          doc.setFont('helvetica', 'normal')
          doc.setTextColor(...C.subtle)
          doc.setFontSize(7)
          doc.text('Use the AI Fixes panel in ExposureIQ to generate ready-to-apply nginx, iptables, and Cloudflare configs for each critical asset.', MARGIN + 6, fy + 13, { maxWidth: CW - 10 })
        }

        pageFooter(doc, pageNum, TOTAL_PAGES, W, domain, dateStr)
      }

      doc.save(`ExposureIQ-Report-${domain}-${now.toISOString().slice(0, 10)}.pdf`)
    } catch (err) {
      console.error('PDF generation error:', err)
      alert('Failed to generate report: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={generate}
      disabled={loading || !scan}
      className="flex items-center gap-2 px-4 py-2.5 bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] text-[#8b949e] hover:text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-all disabled:opacity-50 group"
      title="Export Professional PDF Report"
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin text-[#58a6ff]" />
      ) : (
        <FileText className="w-4 h-4 group-hover:text-[#58a6ff] transition-colors" />
      )}
      <span className="hidden sm:inline">{loading ? 'Building PDF…' : 'PDF Report'}</span>
    </button>
  )
}

// ── Narrative builder ─────────────────────────────────────────────────────────
function buildNarrative(domain, r, rc, subdomains, highRisk, breachCount) {
  const totalAssets = r.resolvedSubdomains ?? subdomains.length
  const ipCount = (r.uniqueIPs ?? []).length
  const shodanAvail = r.shodan && Object.keys(r.shodan).length > 0

  let text = `The automated OSINT assessment of ${domain} identified ${totalAssets} live asset${totalAssets !== 1 ? 's' : ''} across ${ipCount} unique IP address${ipCount !== 1 ? 'es' : ''}. `

  if (rc.High > 0) {
    text += `Of these, ${rc.High} asset${rc.High > 1 ? 's' : ''} were classified as HIGH RISK due to the exposure of sensitive administrative services, dangerous open ports, or presence in known breach databases. `
  }
  if (rc.Medium > 0) {
    text += `An additional ${rc.Medium} asset${rc.Medium > 1 ? 's' : ''} present medium-level risk, primarily from insecure HTTP-only configurations. `
  }
  if (breachCount > 0) {
    text += `The domain has ${breachCount} breach record${breachCount > 1 ? 's' : ''} on HaveIBeenPwned, indicating potential credential exposure for staff or customers. `
  } else {
    text += `No credential breach records were found at the time of this scan. `
  }
  if (shodanAvail) {
    text += `Shodan telemetry provided service-level intelligence including banner data, OS fingerprinting, and version disclosure. `
  }
  text += `Immediate remediation priority should be given to internet-facing services exposing SSH (22), database ports (3306, 5432, 27017), or admin interfaces without network access controls.`
  return text
}

// ── Key findings builder ──────────────────────────────────────────────────────
function buildFindings(domain, r, rc, subdomains, highRisk, breachCount) {
  const findings = []
  if (rc.High > 0) {
    findings.push({
      title: `${rc.High} HIGH-RISK ASSET${rc.High > 1 ? 'S' : ''} DETECTED`,
      body: highRisk.slice(0, 3).map(s => s.subdomain).join(', ') + (highRisk.length > 3 ? ` and ${highRisk.length - 3} more…` : ''),
      color: C.red,
    })
  }
  if (breachCount > 0) {
    findings.push({
      title: `CREDENTIAL BREACH EXPOSURE — ${breachCount} RECORD${breachCount > 1 ? 'S' : ''}`,
      body: `Employee or customer accounts for ${domain} have been found in public data breach dumps. Immediate password resets and MFA enforcement are recommended.`,
      color: C.purple,
    })
  }
  const httpOnly = subdomains.filter(s => s.ports?.includes(80) && !s.ports?.includes(443))
  if (httpOnly.length > 0) {
    findings.push({
      title: `${httpOnly.length} ENDPOINT${httpOnly.length > 1 ? 'S' : ''} SERVING UNENCRYPTED HTTP`,
      body: `Assets without HTTPS are vulnerable to MitM attacks and violate modern security baselines. Redirect all HTTP traffic to HTTPS and enforce HSTS.`,
      color: C.yellow,
    })
  }
  const dbPorts = [3306, 5432, 27017, 6379, 1433, 9200]
  const dbExposed = subdomains.filter(s => (s.ports ?? []).some(p => dbPorts.includes(Number(p))))
  if (dbExposed.length > 0) {
    findings.push({
      title: `DATABASE PORTS EXPOSED ON ${dbExposed.length} ASSET${dbExposed.length > 1 ? 'S' : ''}`,
      body: `Internet-accessible database services (MySQL, PostgreSQL, MongoDB, Redis, etc.) pose critical data exfiltration risk. Apply strict firewall rules immediately.`,
      color: C.red,
    })
  }
  if (findings.length === 0) {
    findings.push({
      title: 'NO CRITICAL FINDINGS DETECTED',
      body: `No high-severity issues were identified during this scan. Maintain this posture with regular rescans and keep all services and frameworks up to date.`,
      color: C.green,
    })
  }
  return findings

  // eslint-disable-next-line no-unreachable
  void [C, buildNarrative] // suppress unused warnings
}
