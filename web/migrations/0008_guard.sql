-- Old attempts are cleared by age on every check, so that lookup needs its own index.
CREATE INDEX attempts_at ON attempts(at);
