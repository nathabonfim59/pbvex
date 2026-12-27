package runtime

import (
	"context"
	"slices"
	"testing"

	"github.com/nathabonfim59/pbvex/backend/internal/deploy"
	"github.com/nathabonfim59/pbvex/backend/internal/schema"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tests"
)

// queryResult runs one query expression over a table that holds the numbers
// -7, 1, 5 and 7.5 and returns the sorted "n" of every document it found.
func queryResult(t *testing.T, expression string) ([]float64, error) {
	t.Helper()
	app, err := tests.NewTestAppWithConfig(core.BaseAppConfig{})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(app.Cleanup)
	if err := schema.Bootstrap(app); err != nil {
		t.Fatal(err)
	}
	col := core.NewBaseCollection("numbers")
	col.Fields.Add(&core.DateField{Name: "created", System: true, Hidden: true})
	col.Fields.Add(&core.JSONField{Name: documentDataField, Required: true, MaxSize: 1 << 20})
	col.Fields.Add(&core.JSONField{Name: schema.DocumentOrderField, Required: true, Hidden: true, MaxSize: 4 << 20})
	col.AddIndex("idx_pbvex_numbers_by_n", false, "json_extract(_pbvex_order, '$.n'), created, id", "")
	if err := app.Save(col); err != nil {
		t.Fatal(err)
	}
	manifest := deploy.DeploymentManifest{DeploymentID: "numbers", Schema: map[string]any{"tables": []any{
		map[string]any{
			"tableName": "numbers",
			"fields":    map[string]any{"n": map[string]any{"type": "number"}},
			"indexes":   []any{map[string]any{"name": "by_n", "fields": []any{"n"}}},
		},
	}}}
	descriptors := []deploy.FunctionDescriptor{
		{Name: "seed", Type: deploy.FunctionTypeMutation, Visibility: deploy.FunctionVisibilityPublic, ModulePath: "x", ExportName: "seed"},
		{Name: "check", Type: deploy.FunctionTypeQuery, Visibility: deploy.FunctionVisibilityPublic, ModulePath: "x", ExportName: "check"},
	}
	bundle := `
__pbvex.registerFunction({name:"seed",type:"mutation",visibility:"public",modulePath:"x",exportName:"seed"}, ctx => { for (const n of [-7, 1, 5, 7.5]) ctx.db.insert("numbers", {n}); return null; });
__pbvex.registerFunction({name:"check",type:"query",visibility:"public",modulePath:"x",exportName:"check"}, ctx => ` + expression + `);`
	m := NewManager(DefaultConfig())
	if err := m.Compile("numbers", bundle, descriptors, deploy.DefaultDeploymentConfig); err != nil {
		t.Fatal(err)
	}
	if _, err := m.InvokeWithDatabase(context.Background(), "numbers", "seed", nil, nil, "", app, manifest); err != nil {
		t.Fatal(err)
	}
	result, err := m.InvokeWithDatabase(context.Background(), "numbers", "check", nil, nil, "", app, manifest)
	if err != nil {
		return nil, err
	}
	rows, ok := result.([]any)
	if !ok {
		t.Fatalf("query returned %#v", result)
	}
	out := []float64{}
	for _, row := range rows {
		n, ok := finiteNumber(row.(map[string]any)["n"])
		if !ok {
			t.Fatalf("query returned %#v", row)
		}
		out = append(out, n)
	}
	// Documents created in the same millisecond have no order of their own.
	slices.Sort(out)
	return out, nil
}

func TestFullTableScanReadsTheTableAndComposes(t *testing.T) {
	for _, tc := range []struct {
		name, expression string
		want             []float64
	}{
		{"collect", `ctx.db.query("numbers").fullTableScan().collect()`, []float64{-7, 1, 5, 7.5}},
		{"order", `ctx.db.query("numbers").fullTableScan().order("desc").take(9)`, []float64{-7, 1, 5, 7.5}},
		{"filter", `ctx.db.query("numbers").fullTableScan().filter(q => q.gt(q.field("n"), 1)).collect()`, []float64{5, 7.5}},
		{"page", `(() => { const q = ctx.db.query("numbers").fullTableScan(); const a = q.paginate({cursor: null, numItems: 3}); return a.page.concat(q.paginate({cursor: a.continueCursor, numItems: 3}).page); })()`, []float64{-7, 1, 5, 7.5}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got, err := queryResult(t, tc.expression)
			if err != nil {
				t.Fatal(err)
			}
			if !slices.Equal(got, tc.want) {
				t.Fatalf("got %v want %v", got, tc.want)
			}
		})
	}
}

func TestFullTableScanAndIndexExcludeEachOther(t *testing.T) {
	for _, expression := range []string{
		`ctx.db.query("numbers").fullTableScan().withIndex("by_n").collect()`,
		`ctx.db.query("numbers").withIndex("by_n").fullTableScan().collect()`,
		`ctx.db.query("numbers").fullTableScan().fullTableScan().collect()`,
		`ctx.db.query("numbers").fullTableScan("by_n").collect()`,
	} {
		if got, err := queryResult(t, expression); err == nil {
			t.Errorf("%s returned %v, want an error", expression, got)
		}
	}
}

func TestFilterDivisionIsFloatingPoint(t *testing.T) {
	for _, tc := range []struct {
		name, expression string
		want             []float64
	}{
		{"field by literal", `q.eq(q.div(q.field("n"), 2), 2.5)`, []float64{5}},
		{"field by explicit literal", `q.eq(q.div(q.field("n"), q.literal(2)), 0.5)`, []float64{1}},
		{"literal by literal", `q.eq(q.div(q.literal(5), q.literal(2)), q.add(q.literal(2), q.literal(0.5)))`, []float64{-7, 1, 5, 7.5}},
		{"sum by literal", `q.eq(q.div(q.add(q.field("n"), q.field("n")), 4), 2.5)`, []float64{5}},
		{"comparison", `q.gt(q.div(q.field("n"), 2), 2)`, []float64{5, 7.5}},
		{"negative", `q.eq(q.div(q.field("n"), 2), -3.5)`, []float64{-7}},
		{"remainder", `q.eq(q.mod(q.field("n"), 2), 1)`, []float64{1, 5}},
		{"negative remainder", `q.eq(q.mod(q.field("n"), 2), -1)`, []float64{-7}},
		{"remainder of a fraction", `q.eq(q.mod(q.field("n"), 2), 1.5)`, []float64{7.5}},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got, err := queryResult(t, `ctx.db.query("numbers").filter(q => `+tc.expression+`).collect()`)
			if err != nil {
				t.Fatal(err)
			}
			if !slices.Equal(got, tc.want) {
				t.Fatalf("got %v want %v", got, tc.want)
			}
		})
	}
}
