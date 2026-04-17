// Port → Service label mapping with risk tier
export const PORT_SERVICES = {
    20: { name: 'FTP Data', danger: 'high' },
    21: { name: 'FTP', danger: 'high' },
    22: { name: 'SSH', danger: 'high' },
    23: { name: 'Telnet', danger: 'high' },
    25: { name: 'SMTP', danger: 'med' },
    53: { name: 'DNS', danger: 'low' },
    69: { name: 'TFTP', danger: 'high' },
    80: { name: 'HTTP', danger: 'med' },
    110: { name: 'POP3', danger: 'med' },
    111: { name: 'RPC', danger: 'high' },
    143: { name: 'IMAP', danger: 'med' },
    161: { name: 'SNMP', danger: 'high' },
    389: { name: 'LDAP', danger: 'high' },
    443: { name: 'HTTPS', danger: 'low' },
    445: { name: 'SMB', danger: 'high' },
    465: { name: 'SMTPS', danger: 'low' },
    514: { name: 'Syslog', danger: 'med' },
    587: { name: 'SMTP/TLS', danger: 'low' },
    636: { name: 'LDAPS', danger: 'low' },
    873: { name: 'Rsync', danger: 'high' },
    993: { name: 'IMAPS', danger: 'low' },
    995: { name: 'POP3S', danger: 'low' },
    1194: { name: 'OpenVPN', danger: 'low' },
    1433: { name: 'MSSQL', danger: 'high' },
    1521: { name: 'Oracle DB', danger: 'high' },
    1883: { name: 'MQTT', danger: 'high' },
    2049: { name: 'NFS', danger: 'high' },
    2181: { name: 'Zookeeper', danger: 'high' },
    2375: { name: 'Docker API', danger: 'high' },
    2376: { name: 'Docker TLS', danger: 'high' },
    3000: { name: 'Dev Server', danger: 'high' },
    3306: { name: 'MySQL', danger: 'high' },
    3389: { name: 'RDP', danger: 'high' },
    4200: { name: 'Angular Dev', danger: 'high' },
    5000: { name: 'Dev API', danger: 'high' },
    5432: { name: 'PostgreSQL', danger: 'high' },
    5672: { name: 'RabbitMQ', danger: 'high' },
    5900: { name: 'VNC', danger: 'high' },
    6379: { name: 'Redis', danger: 'high' },
    7001: { name: 'WebLogic', danger: 'high' },
    7474: { name: 'Neo4j', danger: 'high' },
    8000: { name: 'HTTP Alt', danger: 'med' },
    8080: { name: 'HTTP Proxy', danger: 'med' },
    8443: { name: 'HTTPS Alt', danger: 'low' },
    8888: { name: 'Jupyter', danger: 'high' },
    9000: { name: 'Portainer/PHP', danger: 'high' },
    9042: { name: 'Cassandra', danger: 'high' },
    9200: { name: 'Elasticsearch', danger: 'high' },
    9300: { name: 'Elasticsearch', danger: 'high' },
    11211: { name: 'Memcached', danger: 'high' },
    15672: { name: 'RabbitMQ UI', danger: 'high' },
    27017: { name: 'MongoDB', danger: 'high' },
    27018: { name: 'MongoDB Shard', danger: 'high' },
    50000: { name: 'SAP', danger: 'high' },
}

const DANGER_COLORS = {
    high: { text: 'text-[#f85149]', bg: 'bg-[#f85149]/10', border: 'border-[#f85149]/20' },
    med: { text: 'text-[#d29922]', bg: 'bg-[#d29922]/10', border: 'border-[#d29922]/20' },
    low: { text: 'text-[#3fb950]', bg: 'bg-[#3fb950]/10', border: 'border-[#3fb950]/20' },
}

export function getPortInfo(port) {
    const p = Number(port)
    return PORT_SERVICES[p] ?? { name: `Port ${p}`, danger: 'low' }
}

export function getPortColors(port) {
    const info = getPortInfo(port)
    return { ...info, ...DANGER_COLORS[info.danger] }
}
