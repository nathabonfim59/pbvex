// Command vectors writes random validators and values with the Go server's verdict on each, one JSON
// object per line, for the Blood server to reproduce. See conformance/vectors.sh.
package main

import (
	"bufio"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"math"
	"math/rand"
	"os"
	"strconv"

	"github.com/nathabonfim59/pbvex/backend/internal/deploy"
	"github.com/nathabonfim59/pbvex/backend/internal/schema"
)

type obj = map[string]any

var (
	r    *rand.Rand
	root = []byte("0123456789abcdef0123456789abcdef")
)

func pick[T any](xs ...T) T { return xs[r.Intn(len(xs))] }

func signedID(table string) string {
	raw := fmt.Sprintf("%015x", r.Int63n(1<<59))
	payload := fmt.Sprintf(`{"v":2,"k":1,"n":"root","t":%q,"r":%q}`, table, raw)
	mac := schema.OpaqueIDVersionMAC(root, 1, []byte(payload))
	if r.Intn(6) == 0 {
		mac[0] ^= 1
	}
	e := base64.RawURLEncoding
	return "pbv2.1." + e.EncodeToString([]byte(payload)) + "." + e.EncodeToString(mac)
}

func text() string {
	return pick("", "a", "b", "abc", "é", "日本", "\u2028x", "a\"b\\c", "\b\t\n\f\r\x01\x1f\x7f", "<&>", "Ω😀", "constructor", "x.y", strconv.Itoa(r.Intn(100)))
}

func number() float64 {
	switch r.Intn(6) {
	case 0:
		return float64(r.Intn(20) - 10)
	case 1:
		return math.Copysign(0, -1)
	case 2:
		return pick(1e21, 1e-7, 123456789012345680000, 0.1, 5e-324, 1.7976931348623157e308, -1e-6, 1e20, 9007199254740993)
	case 3:
		return r.NormFloat64() * math.Pow(10, float64(r.Intn(40)-20))
	case 4:
		f := math.Float64frombits(r.Uint64())
		if math.IsNaN(f) || math.IsInf(f, 0) {
			return 1.5
		}
		return f
	}
	return float64(r.Intn(1000)) / 8
}

func integer() obj {
	b := make([]byte, pick(8, 8, 8, 8, 7))
	r.Read(b)
	return obj{"$integer": base64.StdEncoding.EncodeToString(b)}
}

func blob() obj {
	b := make([]byte, r.Intn(6))
	r.Read(b)
	s := base64.StdEncoding.EncodeToString(b)
	if r.Intn(10) == 0 {
		s += "="
	}
	return obj{"$bytes": s}
}

func key() string { return pick("a", "b", "c", "name", "long key", "k1", "$bad", "é", "x.y", "_id") }

func anyValue(d int) any {
	n := 9
	if d <= 0 {
		n = 7
	}
	switch r.Intn(n) {
	case 0:
		return nil
	case 1:
		return r.Intn(2) == 0
	case 2:
		return number()
	case 3:
		return text()
	case 4:
		return integer()
	case 5:
		return blob()
	case 6:
		return signedID(pick("users", "posts"))
	case 7:
		out := []any{}
		for i := r.Intn(4); i > 0; i-- {
			out = append(out, anyValue(d-1))
		}
		return out
	}
	out := obj{}
	for i := r.Intn(4); i > 0; i-- {
		out[key()] = anyValue(d - 1)
	}
	return out
}

func validator(d int) obj {
	simple := []string{"string", "number", "float64", "boolean", "any", "null", "int64", "bytes"}
	if d <= 0 || r.Intn(3) == 0 {
		switch r.Intn(5) {
		case 0:
			return obj{"type": "id", "tableName": pick("users", "posts")}
		case 1:
			return obj{"type": "literal", "value": anyValue(1)}
		}
		v := obj{"type": pick(simple...)}
		if r.Intn(40) == 0 {
			v["extra"] = true
		}
		return v
	}
	switch r.Intn(9) {
	case 0:
		return obj{"type": "array", "item": validator(d - 1)}
	case 1:
		if r.Intn(5) == 0 {
			return obj{"type": "object"}
		}
		shape := obj{}
		for i := r.Intn(4); i > 0; i-- {
			shape[pick("a", "b", "c", "name", "k1", "x.y", "_id")] = validator(d - 1)
		}
		return obj{"type": "object", pick("shape", "shape", "fields"): shape}
	case 2:
		return obj{"type": "record", "key": pick(obj{"type": "string"}, obj{"type": "literal", "value": "a"}, obj{"type": "union", "validators": []any{obj{"type": "literal", "value": "a"}, obj{"type": "literal", "value": "b"}}}, obj{"type": "number"}), "value": validator(d - 1)}
	case 3:
		bs := []any{}
		for i := r.Intn(4); i >= 0; i-- {
			bs = append(bs, validator(d-1))
		}
		return obj{"type": "union", "validators": bs}
	case 4:
		return obj{"type": "optional", "validator": validator(d - 1)}
	case 5:
		c := validator(d - 1)
		return obj{"type": "defaulted", "validator": c, "defaultValue": sample(c, d)}
	case 6:
		c := validator(d - 1)
		return obj{"type": "recursive", "name": "Tree", "validator": obj{"type": "object", "shape": obj{"a": c, "b": obj{"type": "optional", "validator": obj{"type": pick("ref", "ref", "delayed"), "name": pick("Tree", "Tree", "Tree", "Nope")}}}}}
	case 7:
		return obj{"type": "image", "thumbs": []any{pick("96x96", "0x0", "640x0", "64x64f", "640x0f", "4097x1", "ax1", "10x10z")}, "mimeTypes": []any{pick("image/png", "image/jpeg", "text/html")}}
	}
	return validator(d - 1)
}

// sample makes a value that usually satisfies v.
func sample(v any, d int) any {
	o, _ := v.(obj)
	if r.Intn(25) == 0 || d < -6 {
		return anyValue(1)
	}
	switch o["type"] {
	case "string":
		return text()
	case "number", "float64":
		return number()
	case "boolean":
		return r.Intn(2) == 0
	case "null":
		return nil
	case "int64":
		return integer()
	case "bytes":
		return blob()
	case "literal":
		return o["value"]
	case "id":
		return signedID(o["tableName"].(string))
	case "image":
		return pick("pbv_0123456789abcdef0123456789abcdef", "pbv_0123456789ABCDEF0123456789abcdef", "nope")
	case "array":
		out := []any{}
		for i := r.Intn(4); i > 0; i-- {
			out = append(out, sample(o["item"], d-1))
		}
		return out
	case "record":
		out := obj{}
		for i := r.Intn(3); i > 0; i-- {
			out[pick("a", "b", "c")] = sample(o["value"], d-1)
		}
		return out
	case "union":
		bs := o["validators"].([]any)
		return sample(bs[r.Intn(len(bs))], d-1)
	case "optional", "defaulted", "recursive":
		return sample(o["validator"], d-1)
	case "object":
		shape, _ := o["shape"].(obj)
		if shape == nil {
			shape, _ = o["fields"].(obj)
		}
		out := obj{}
		for k, c := range shape {
			if r.Intn(6) > 0 {
				out[k] = sample(c, d-1)
			}
		}
		if r.Intn(20) == 0 {
			out[key()] = anyValue(0)
		}
		return out
	}
	return anyValue(d - 1)
}

func main() {
	n, _ := strconv.Atoi(os.Args[1])
	seed, _ := strconv.ParseInt(os.Args[2], 10, 64)
	r = rand.New(rand.NewSource(seed))
	w := bufio.NewWriter(os.Stdout)
	defer w.Flush()
	enc := json.NewEncoder(w)
	enc.SetEscapeHTML(false)
	check := func(id, table string) bool {
		t, _, ok := schema.VerifyOpaqueID(id, "root", root, nil, 0, nil, nil)
		return ok && t == table
	}
	canonical := func(v any) any {
		s, err := deploy.CanonicalJSON(v)
		if err != nil {
			return nil
		}
		return s
	}
	for i := 0; i < n; i++ {
		// A round trip gives values the shape they have after a request is decoded.
		var v obj
		var x any
		b, _ := json.Marshal(validator(3))
		_ = json.Unmarshal(b, &v)
		b, _ = json.Marshal(sample(v, 3))
		_ = json.Unmarshal(b, &x)
		out := obj{"validator": v, "value": x, "canonical": canonical(x), "descriptor": schema.ValidateDescriptor(v), "indexable": schema.IndexableValidator(v), "wire": schema.CanonicalWire(x), "component": schema.ValidateComponentValue(v, x)}
		if got, err := schema.NormalizeValue(v, x, check); err == nil {
			out["normalized"] = canonical(got)
		}
		if k, err := schema.OrderKeyWithID(v, x, true, check); err == nil {
			out["order"] = k
		}
		if k, err := schema.GenericOrderKey(x, true); err == nil {
			out["generic"] = k
		}
		fields := obj{"f": v, "g": obj{"type": "optional", "validator": obj{"type": "string"}}}
		doc := obj{"f": x}
		if got, err := schema.NormalizeDocument(fields, doc, false, true, check); err == nil {
			out["document"] = canonical(got)
			if p, err := schema.OrderDataWithID(fields, got, check); err == nil {
				out["projection"] = canonical(p)
			}
		}
		if err := enc.Encode(out); err != nil {
			panic(err)
		}
	}
}
