-- 0004_g2_guards.sql — distinguishable guard tables for precise 409s.
--
-- SQLite CHECK failure messages carry the constraint EXPRESSION, not the
-- table name ("CHECK constraint failed: ok = 1"). place_order maps a failed
-- batch to a precise reason code (insufficient stock vs coupon race), so the
-- coupon guard gets its own table with a distinct expression. Rows in either
-- guard table are deleted at the end of each guarded batch; failed batches
-- roll back completely.
CREATE TABLE coupon_guards (
  coupon_ok INTEGER NOT NULL CHECK (coupon_ok = 1)
) STRICT;
