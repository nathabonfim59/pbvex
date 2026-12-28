// Command manifests mutates real manifests at random and writes the Go server's verdict on each, one
// JSON object per line. See conformance/manifests.sh.
package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"math/rand"
	"os"
	"strconv"

	"github.com/nathabonfim59/pbvex/backend/internal/deploy"
	"github.com/pocketbase/pocketbase/tools/cron"
)

type obj = map[string]any

var r *rand.Rand

func pick[T any](xs ...T) T { return xs[r.Intn(len(xs))] }

func clone(v any) any {
	b, _ := json.Marshal(v)
	var out any
	_ = json.Unmarshal(b, &out)
	return out
}

// A slot is one place in the manifest that a mutation can rewrite.
type slot struct {
	get func() any
	set func(any)
	del func()
	dup func()
}

func slots(v any, out *[]slot) {
	switch x := v.(type) {
	case obj:
		for k := range x {
			*out = append(*out, slot{func() any { return x[k] }, func(n any) { x[k] = n }, func() { delete(x, k) }, func() { x[k+"x"] = clone(x[k]) }})
			slots(x[k], out)
		}
	case []any:
		for i := range x {
			*out = append(*out, slot{func() any { return x[i] }, func(n any) { x[i] = n }, func() { x[i] = nil }, func() { x[i] = clone(x[r.Intn(len(x))]) }})
			slots(x[i], out)
		}
	}
}

func junk() any {
	return pick[any](nil, true, false, 0.0, 1.0, -1.0, 1.5, 65536.0, 16777217.0, 67108865.0, "", "a", "public", "internal", "query", "mutation", "action", "httpAction",
		"GET", "x/", "/x", "call/x", "a.b", "constructor", "$x", "@daily", "*/5 * * * *", "users", "_pbvex_jobs", "PBVEX_JOBS", "pbvex_cmp_x", "default", "..", "pbvex/migrations/a.ts",
		[]any{}, obj{}, []any{"a"}, obj{"type": "string"}, obj{"type": "id", "tableName": "nope"}, obj{"type": "optional", "validator": obj{"type": "string"}},
		obj{"type": "object", "shape": obj{"a.b": obj{"type": "string"}}}, obj{"method": "GET", "path": "p"}, obj{"method": "POST", "pathPrefix": "p/"}, obj{"type": "any"}, obj{"type": "object"})
}

// extras adds the parts that few real manifests have.
func extras(m obj) {
	table := ""
	if s, ok := m["schema"].(obj); ok {
		if ts, ok := s["tables"].([]any); ok && len(ts) > 0 {
			table, _ = ts[r.Intn(len(ts))].(obj)["tableName"].(string)
		}
	}
	if r.Intn(2) == 0 {
		var list []any
		for i := 0; i < 1+r.Intn(3); i++ {
			e := obj{"name": pick("a", "b", "welcome", "w-1_x", "Bad", "z"), "subject": pick("Hi {{name}}", "", "x\ny")}
			if r.Intn(3) > 0 {
				e["text"] = pick("t", "", "<é>")
			}
			if r.Intn(3) > 0 {
				e["html"] = "<p>"
			}
			list = append(list, e)
		}
		m["emailTemplates"] = obj{"sha256": fmt.Sprintf("%064x", r.Uint64()), "entries": list}
	}
	if r.Intn(2) == 0 && table != "" {
		var list []any
		for i := 0; i < 1+r.Intn(3); i++ {
			from, to := obj{"type": "object", "shape": obj{"a": obj{"type": "string"}}}, pick(obj{"type": "object"}, obj{"type": "object", "shape": obj{}})
			fh, _ := deploy.CanonicalHash(from)
			th, _ := deploy.CanonicalHash(to)
			list = append(list, obj{"id": strconv.Itoa(i+r.Intn(2)) + pick("", "_a", ".b-c", "/"), "table": table, "mode": "transactional", "from": from, "to": to, "sourceSchemaHash": fh, "targetSchemaHash": th,
				"checksum": fmt.Sprintf("%064x", 7), "modulePath": pick("pbvex/migrations/a.ts", "pbvex/migrations/a.js", "x.ts"), "exportName": pick("default", "up", "1"), "reversibility": "reversible"})
		}
		m["migrations"] = list
	}
	if fns, ok := m["functions"].([]any); ok && len(fns) > 0 && r.Intn(2) == 0 {
		f := fns[r.Intn(len(fns))].(obj)
		m["cronJobs"] = []any{obj{"name": pick("a", "b-1", "A"), "schedule": schedule(), "functionName": f["name"], "args": pick[any](nil, obj{}, obj{"$integer": "AQAAAAAAAAA="})}}
	}
	if c, ok := m["components"].(obj); ok && r.Intn(2) == 0 {
		defs := c["definitions"].([]any)
		d := defs[r.Intn(len(defs))].(obj)
		mount := obj{"name": pick("m", "auth", "lib"), "componentId": d["componentId"]}
		parent := c["mounts"].([]any)[0].(obj)
		if r.Intn(2) == 0 {
			parent["children"] = []any{mount}
		} else {
			c["mounts"] = append(c["mounts"].([]any), mount)
		}
		if r.Intn(2) == 0 {
			d["args"] = pick[any](obj{"type": "string"}, obj{"type": "object", "shape": obj{"a": obj{"type": "optional", "validator": obj{"type": "string"}}}})
			mount["args"] = pick[any]("x", obj{}, obj{"a": "q"}, nil)
		}
		if r.Intn(2) == 0 {
			d["env"] = obj{pick("K", "$K"): pick[any](obj{"type": "value", "value": "v"}, obj{"type": "envVar", "name": "N"}, obj{"type": "envVar", "value": "N"}, obj{"type": "value", "value": "v", "name": "N"})}
		}
		if r.Intn(2) == 0 {
			d["dependencies"] = []any{pick[any](d["componentId"], defs[0].(obj)["componentId"], "nope")}
		}
	}
}

func schedule() string {
	if r.Intn(8) == 0 {
		return pick("@daily", "@yearly", "@reboot", "* * * *", "* * * * * *", "")
	}
	field := func() string {
		return pick("*", "*/5", "1", "0", "7", "1-5", "1-5/2", "5-1", "1,2,3", "*/0", "*/60", "31", "+3", "01", "1/2", "-1", "1-", "a", "59", "12", "", "1-2-3", "99999999999999999999")
	}
	good := func() string { return pick("*", "*/2", "1", "1-5", "2-6/2", "1,3") }
	s := ""
	bad := r.Intn(10)
	for i := 0; i < 5; i++ {
		if i > 0 {
			s += " "
		}
		if i == bad {
			s += field()
		} else {
			s += good()
		}
	}
	return s
}

func main() {
	count, _ := strconv.Atoi(os.Args[1])
	seed, _ := strconv.ParseInt(os.Args[2], 10, 64)
	r = rand.New(rand.NewSource(seed))
	var seeds []any
	for _, path := range os.Args[3:] {
		b, err := os.ReadFile(path)
		if err != nil {
			panic(err)
		}
		var v any
		if err := json.Unmarshal(b, &v); err != nil {
			panic(err)
		}
		// Whole applications are slow to repeat, so keep a few functions of each.
		m := v.(obj)
		if f, ok := m["functions"].([]any); ok && len(f) > 12 {
			m["functions"] = f[:12]
			delete(m, "cronJobs")
		}
		seeds = append(seeds, m)
	}
	w := bufio.NewWriter(os.Stdout)
	defer w.Flush()
	for i := 0; i < count; i++ {
		m := clone(seeds[r.Intn(len(seeds))]).(obj)
		if r.Intn(3) > 0 {
			extras(m)
		}
		for n := pick(0, 0, 1, 1, 2, 3); n > 0; n-- {
			var all []slot
			slots(m, &all)
			s := all[r.Intn(len(all))]
			switch r.Intn(4) {
			case 0:
				s.del()
			case 1:
				s.dup()
			default:
				s.set(junk())
			}
		}
		input := clone(m)
		out := obj{"input": input}
		if parsed, err := deploy.ValidateManifest(input); err != nil {
			out["error"] = err.Error()
		} else {
			out["manifest"] = clone(parsed)
			c, _ := deploy.CanonicalJSON(clone(parsed))
			out["hash"] = deploy.HashSha256Bytes([]byte(c))
		}
		expr := schedule()
		out["cron"] = expr
		if s, err := cron.NewSchedule(expr); err == nil {
			bits := func(m map[int]struct{}) string {
				var b uint64
				for k := range m {
					b |= 1 << k
				}
				return strconv.FormatUint(b, 10)
			}
			out["due"] = bits(s.Minutes) + " " + bits(s.Hours) + " " + bits(s.Days) + " " + bits(s.Months) + " " + bits(s.DaysOfWeek)
		}
		b, _ := json.Marshal(out)
		_, _ = w.Write(append(b, '\n'))
	}
}
