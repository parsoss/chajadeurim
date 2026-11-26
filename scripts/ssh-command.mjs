function shellQuote(value) {
  return `'${value.replaceAll("'", "'\"'\"'")}'`;
}

export function remoteNodeArgs(source, payload, { tty = false } = {}) {
  return [
    ...(tty ? ["-t"] : []),
    "-J", "sparcs-jump",
    "-p", "19270",
    "-o", "ConnectTimeout=10",
    "-o", "StrictHostKeyChecking=yes",
    "-o", "ServerAliveInterval=15",
    "-o", "ServerAliveCountMax=2",
    "sparcs@newbies.inet.sparcs.net",
    `source "$HOME/.nvm/nvm.sh" && cd /home/sparcs/chajadeurim/backend && node --env-file=.env --input-type=module -e ${shellQuote(source)} -- ${shellQuote(JSON.stringify(payload))}`,
  ];
}
