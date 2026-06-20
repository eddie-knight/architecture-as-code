// SPDX-FileCopyrightText: 2024 CalmStudio contributors - see NOTICE file
//
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect } from 'vitest';
import { parseControlCatalog, GemaraParseError } from './parse.js';
import { maraControlsCatalog } from './__fixtures__/mara-controls.js';

describe('parseControlCatalog', () => {
  it('parses a representative MARA catalog body', () => {
    const cat = parseControlCatalog(maraControlsCatalog);
    expect(cat.metadata).toEqual({ id: 'mara-controls', title: 'MARA Control Catalog', version: '0.3.0' });
    expect(cat.controls).toHaveLength(2);

    const vs = cat.controls[0]!;
    expect(vs.id).toBe('MARA-VS-007');
    expect(vs.title).toBe('Vector store tenant isolation');
    expect(vs.description).toBe('Per-tenant logical isolation of vector data');
    expect(vs.assessmentRequirements).toHaveLength(1);
    expect(vs.assessmentRequirements![0]).toEqual({
      id: 'MARA-VS-007-AR1',
      text: 'The vector store MUST enforce per-tenant logical isolation of embeddings.',
      applicability: ['multi-tenant'],
    });
  });

  it('ignores unknown fields (threats, guidelines, mapping-references)', () => {
    const cat = parseControlCatalog(maraControlsCatalog);
    expect(cat.controls[0]).not.toHaveProperty('threats');
    expect(cat.controls[0]).not.toHaveProperty('guidelines');
  });

  it('parses a JSON string (the Paste fallback)', () => {
    const cat = parseControlCatalog(JSON.stringify(maraControlsCatalog));
    expect(cat.controls.map((c) => c.id)).toEqual(['MARA-VS-007', 'MARA-GW-001']);
  });

  it('accepts `name` as a title alias and `objective` as a description alias', () => {
    const cat = parseControlCatalog({
      metadata: { id: 'x' },
      controls: [{ id: 'C1', name: 'Aliased title', objective: 'Aliased description' }],
    });
    expect(cat.controls[0]!.title).toBe('Aliased title');
    expect(cat.controls[0]!.description).toBe('Aliased description');
  });

  it('accepts controls as an id-keyed object, using the key as id', () => {
    const cat = parseControlCatalog({
      metadata: { id: 'x' },
      controls: { 'CCC.ObjStor.OS01': { title: 'Encryption at rest' } },
    });
    expect(cat.controls).toHaveLength(1);
    expect(cat.controls[0]!.id).toBe('CCC.ObjStor.OS01');
    expect(cat.controls[0]!.title).toBe('Encryption at rest');
  });

  it('reads metadata from the top level when there is no metadata object', () => {
    const cat = parseControlCatalog({ id: 'flat', version: '2.0.0', controls: [{ id: 'C1' }] });
    expect(cat.metadata).toEqual({ id: 'flat', version: '2.0.0' });
  });

  it('throws GemaraParseError on non-JSON string', () => {
    expect(() => parseControlCatalog('{not json')).toThrow(GemaraParseError);
  });

  it('throws GemaraParseError on a non-object', () => {
    expect(() => parseControlCatalog(42)).toThrow(GemaraParseError);
  });

  it('throws GemaraParseError when there are no controls', () => {
    expect(() => parseControlCatalog({ metadata: { id: 'empty' }, controls: [] })).toThrow(
      /no controls/,
    );
  });
});
