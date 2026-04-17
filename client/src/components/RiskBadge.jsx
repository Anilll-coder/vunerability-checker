const styles = {
  High:   'bg-[#f85149]/10 text-[#f85149] border-[#f85149]/20',
  Medium: 'bg-[#d29922]/10 text-[#d29922] border-[#d29922]/20',
  Low:    'bg-[#3fb950]/10 text-[#3fb950] border-[#3fb950]/20',
}

const dots = {
  High:   'bg-[#f85149]',
  Medium: 'bg-[#d29922]',
  Low:    'bg-[#3fb950]',
}

export default function RiskBadge({ score }) {
  const currentStyle = styles[score] || styles.Low
  const currentDot = dots[score] || dots.Low
  
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border transition-all hover:scale-105 ${currentStyle}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${currentDot} shadow-[0_0_8px_currentColor]`} />
      {score}
    </span>
  )
}
