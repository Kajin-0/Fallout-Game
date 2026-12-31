"""R16.2 expected outcomes for implementers. No engine, save writes or simulated playthroughs."""
import argparse
from collections import Counter
from itertools import product
import json
import sys
sys.dont_write_bytecode = True
import check


def require(ok, case):
    if not ok:
        raise ValueError(case)


def flags(n):
    return product((False, True), repeat=n)


def traces():
    # The city knows the trip and the player can observe a discrepancy. Personal
    # testimony needs a later conversation. Proof of a no-show never proves a sale.
    for right, returned, original, canceled, rider, observed in flags(6):
        actual = dict(right_trip=right, returned=returned, original=original,
                      canceled=canceled, boarded=rider, saw_absence=observed)
        delivered = right and returned and original and not canceled
        discrepancy = delivered and not rider and observed
        yield "P09", actual, dict(delivered=delivered, proven_false=discrepancy)

    # One surviving person at the instant of a successful pen opening. A reachable
    # hostile here is one able to subdue this person, not just any red outline.
    for bolt, helper, hostile, cart, driver, road in flags(6):
        actual = dict(bolt=bolt, active_helper=helper, captured_if_blocked=hostile,
                      cart=cart, driver=driver, route=road)
        if bolt or helper:
            where = "escaped"
        elif not hostile:
            where = "waiting"
        elif cart and driver and road:
            where = "held-cart"
        else:
            where = "held-yard"
        after = "escaped" if where == "waiting" else where
        yield "P13", actual, dict(at_open=where, after_late_bolt_and_free_exit=after)

    # Reader fixture assumes live city plate, no exemption and no alternative pass.
    for warehouse, city, wants, safe_stop in flags(4):
        actual = dict(released_by_holder=warehouse, discharged_by_city=city,
                      willing=wants, safe_stop_outside=safe_stop)
        yield "P21", actual, dict(legal_return=warehouse and city and wants,
                                  may_stop_outside=warehouse and wants and safe_stop)

    # Spare keys to one lock do not establish a second veto. Check a single
    # displaced service with a known need of 1800 kg and no opening stock.
    for consent, staffed, funded, lock, next_unpaid in flags(5):
        for delivered_kg in (0, 1799, 1800, 2000):
            actual = dict(beatrice_agrees=consent, staffed=staffed, repeat_funded=funded,
                          independent_lock=lock, next_unpaid=next_unpaid,
                          second_run_usable_kg_by_service=delivered_kg)
            can_cancel = all((consent, staffed, funded, lock, next_unpaid, delivered_kg >= 1800))
            yield "P28", actual, dict(cancel_one=can_cancel, other_lane_cancellations=0,
                                      short_kg=max(1800 - delivered_kg, 0))

    # Hold other prerequisites (buyer, blocked friends, live seller and working
    # private line) constant. No other route may disclose the card implicitly.
    for reported, self_id, sighting, card, public, read in flags(6):
        actual = dict(guard_report=reported, self_identified=self_id, card_known=sighting,
                      card_in_hand=card, public_wire=public, chose_first_line=read)
        reached = reported or self_id
        prompt = "none" if not reached else "first-line" if sighting and card else "word"
        yield "P31", actual, dict(prompt=prompt, audience_hears_first=prompt == "first-line" and public and read)

    # Test all 27 configurations of three seats. No proxy, duplicate or corpse votes.
    for seats in product(("absent", "no", "yes"), repeat=3):
        yield "P33", dict(zip(("Marsh", "Mercer", "Castellano"), seats)), dict(stop=seats.count("yes") >= 2)

    # Independent of the demolition route, can an operator start the blade now?
    for disputed, operator, key, live, coils in flags(5):
        actual = dict(disputed=disputed, hostile_operator=operator, key=key, power=live, coils=coils)
        starts = all(actual.values())
        yield "P35", actual, dict(starts=starts, turning_after_operator_dies=starts)

    # The two protected endings here have physical, independent commitments.
    for grant, permanent, command, supply, consent in flags(5):
        actual = dict(grant=grant, permanent=permanent, command=command,
                      fueled_and_held=supply, confirmed=consent)
        signed = all(actual.values())
        yield "P37", actual, dict(annex=signed, commons_taken=signed, survey_sealed=signed)


def validate():
    check.questions()
    owners, _, _ = check.assignments()
    cases, distinct = [], set()
    for page, state, expect in traces():
        key = (page, tuple(state.items()))
        require(key not in distinct, key)
        distinct.add(key)
        cases.append(dict(page=page, owner=owners[page], given=state, expect=expect))
    counts = Counter(c["page"] for c in cases)
    require(counts == {"P09": 64, "P13": 64, "P21": 16, "P28": 128,
                       "P31": 64, "P33": 27, "P35": 32, "P37": 32}, counts)
    def tally(page, field):
        return Counter(c["expect"][field] for c in cases if c["page"] == page)
    # Aggregate counts and independent counterexamples pin decisions in the book.
    require(tally("P09", "delivered")[True] == 4 and tally("P09", "proven_false")[True] == 1, "pouch")
    require(tally("P13", "at_open") == {"escaped": 48, "waiting": 8, "held-cart": 1, "held-yard": 7}, "exit")
    require(tally("P13", "after_late_bolt_and_free_exit") == {"escaped": 56, "held-cart": 1, "held-yard": 7}, "late bolt")
    require(tally("P21", "legal_return")[True] == 2 and tally("P21", "may_stop_outside")[True] == 2, "reader")
    require(tally("P28", "cancel_one")[True] == 2 and tally("P28", "short_kg")[1] == 32, "kitchen")
    require(tally("P31", "prompt") == {"none": 16, "word": 36, "first-line": 12}, "call")
    require(tally("P31", "audience_hears_first")[True] == 3, "microphone")
    require(tally("P33", "stop")[True] == 7, "gallery")
    require(tally("P35", "turning_after_operator_dies")[True] == 1, "blade")
    require(tally("P37", "commons_taken")[True] == 1, "rail")
    return cases


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--jsonl", action="store_true", help="Emit one fixture per line to stdout")
    args = parser.parse_args()
    cases = validate()
    if args.jsonl:
        for c in cases:
            print(json.dumps(c, separators=(",", ":")))
    else:
        print(f"{len(cases)} reference cases across {len(set(c['page'] for c in cases))} scenes. "
              "No game code was executed.")
