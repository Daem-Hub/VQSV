"""Read a Standard MIDI File (format 0 or 1) into timed notes, without any library.

    notes, info = read_midi(path)
    notes: [(start_ms, duration_ms, pitch, velocity, program, channel)], program 0-127 (General MIDI) or 128 for the drum
           channel 10; velocity already scaled by the channel volume (CC 7) and expression (CC 11) at the note's start
    info:  {"format", "tracks", "division", "length_ms", "tempos": [(tick, microseconds per beat)], "programs": {channel: [..]}}

Used by tools/build_music.py for the background music of the original games (the J2ME games played these files with
javax.microedition.media, looping them; they only use notes, program changes, volume, expression, pan and tempo).
"""
from pathlib import Path


def _vlq(data, pos):
    value = 0
    while True:
        byte = data[pos]
        pos += 1
        value = (value << 7) | (byte & 0x7F)
        if not byte & 0x80:
            return value, pos


def _chunks(data):
    pos = 0
    while pos + 8 <= len(data):
        kind, size = data[pos:pos + 4], int.from_bytes(data[pos + 4:pos + 8], "big")
        yield kind, data[pos + 8:pos + 8 + size]
        pos += 8 + size


def _events(track):
    """(absolute tick, kind, values) for one track; running status is handled."""
    pos, tick, status = 0, 0, None
    while pos < len(track):
        delta, pos = _vlq(track, pos)
        tick += delta
        byte = track[pos]
        if byte == 0xFF:                                        # meta event
            kind = track[pos + 1]
            size, pos = _vlq(track, pos + 2)
            yield tick, "meta", (kind, bytes(track[pos:pos + size]))
            pos += size
            if kind == 0x2F:
                return
            continue
        if byte in (0xF0, 0xF7):                                # system exclusive
            size, pos = _vlq(track, pos + 1)
            pos += size
            continue
        if byte & 0x80:
            status, pos = byte, pos + 1
        if status is None:
            raise ValueError("MIDI data without a status byte")
        high, channel = status & 0xF0, status & 0x0F
        width = 1 if high in (0xC0, 0xD0) else 2
        values = tuple(track[pos:pos + width])
        pos += width
        yield tick, high, (channel,) + values


def read_midi(path):
    """path: a MIDI file, or its bytes (songs read straight out of a ZIP)."""
    data = bytes(path) if isinstance(path, (bytes, bytearray)) else Path(path).read_bytes()
    if isinstance(path, (bytes, bytearray)):
        path = "<MIDI bytes>"
    chunks = list(_chunks(data))
    if not chunks or chunks[0][0] != b"MThd":
        raise ValueError(f"{path}: not a MIDI file")
    head = chunks[0][1]
    fmt, ntrks, division = int.from_bytes(head[0:2], "big"), int.from_bytes(head[2:4], "big"), int.from_bytes(head[4:6], "big")
    if division & 0x8000:
        raise ValueError(f"{path}: SMPTE time division is not supported")
    events = []
    for order, (kind, body) in enumerate(c for c in chunks[1:] if c[0] == b"MTrk"):
        for seq, (tick, ev, values) in enumerate(_events(body)):
            events.append((tick, order, seq, ev, values))
    events.sort(key=lambda e: (e[0], e[1], e[2]))
    tempos = [(0, 500000)]
    for tick, _, _, ev, values in events:
        if ev == "meta" and values[0] == 0x51 and len(values[1]) == 3:
            tempo = int.from_bytes(values[1], "big")
            if tempos[-1][0] == tick:
                tempos[-1] = (tick, tempo)
            else:
                tempos.append((tick, tempo))

    def ms(tick):
        """Tick -> milliseconds through the tempo map."""
        total, last_tick, last_tempo = 0.0, 0, tempos[0][1]
        for at, tempo in tempos:
            if at >= tick:
                break
            total += (at - last_tick) * last_tempo / division / 1000
            last_tick, last_tempo = at, tempo
        return total + (tick - last_tick) * last_tempo / division / 1000

    program = [0] * 16
    volume = [100] * 16
    expression = [127] * 16
    used = {}
    open_notes, notes, end_tick = {}, [], 0
    for tick, _, _, ev, values in events:
        end_tick = max(end_tick, tick)
        if ev == "meta":
            continue
        channel = values[0]
        if ev == 0xC0:
            program[channel] = values[1]
            used.setdefault(channel, [])
            if values[1] not in used[channel]:
                used[channel].append(values[1])
        elif ev == 0xB0:
            if values[1] == 7:
                volume[channel] = values[2]
            elif values[1] == 11:
                expression[channel] = values[2]
        elif ev == 0x90 and values[2] > 0:
            vel = round(values[2] * volume[channel] / 127 * expression[channel] / 127)
            prog = 128 if channel == 9 else program[channel]
            open_notes.setdefault((channel, values[1]), []).append((tick, vel, prog))
        elif ev == 0x80 or (ev == 0x90 and values[2] == 0):
            stack = open_notes.get((channel, values[1]))
            if stack:
                start, vel, prog = stack.pop(0)
                notes.append((start, tick, values[1], vel, prog, channel))
    for (channel, pitch), stack in open_notes.items():          # notes never released end with the song
        for start, vel, prog in stack:
            notes.append((start, end_tick, pitch, vel, prog, channel))
    out = []
    for start, stop, pitch, vel, prog, channel in sorted(notes):
        if vel <= 0:
            continue
        begin = ms(start)
        out.append((round(begin), max(1, round(ms(stop) - begin)), pitch, vel, prog, channel))
    info = {"format": fmt, "tracks": ntrks, "division": division, "length_ms": round(ms(end_tick)), "tempos": tempos,
            "programs": {ch: progs for ch, progs in sorted(used.items())}}
    return out, info
