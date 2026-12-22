import { expect, test } from 'vitest';

import { PgDialect } from '~/pg-core/dialect.ts';
import { integer, pgSchema } from '~/pg-core/index.ts';

test('for update of names the table without its schema', () => {
	const billing = pgSchema('billing');
	const invoices = billing.table('invoices', {
		id: integer('id').primaryKey(),
		amount: integer('amount'),
	});

	const dialect = new PgDialect();
	const query = dialect.buildSelectQuery({
		fields: { id: invoices.id },
		table: invoices,
		lockingClause: { strength: 'update', config: { of: invoices } },
		setOperators: [],
	});

	expect(dialect.sqlToQuery(query).sql).toBe(
		'select "id" from "billing"."invoices" for update of "invoices"',
	);
});
