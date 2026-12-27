# Ideas inbox

Raw ideas from the owner, translated into English, close to their meaning. Nothing here is agreed work: an idea
moves to [backlog.md](backlog.md) only after the owner accepts it. Agents never pick work from here.

Statuses: new / discussing / moved (to T-nnn) / dropped.

<!-- Newest on top. Format:

## <short title>
- status: new
- added: YYYY-MM-DD
- idea: what the owner said
- notes: questions and thoughts (optional)

-->

## Separate speed limits for gears 2 and 3
- status: new
- added: 2026-12-27
- idea: the same percentage, but set for gear 2 and gear 3 separately
- notes: the stock app cannot do it. The described write command names the gear it is for, so writing the
  percentage (byte 11) for gear 2 only may work; so far all gears have always reported the same number.
  Byte 10 does differ between gears, but its meaning is unknown. Only a test write can tell: set gear 2
  to 80, read gears 2 and 3, put 90 back. That needs T-001 done and the shared limit (T-002) working
