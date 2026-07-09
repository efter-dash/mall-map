import os, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
from http.server import HTTPServer, SimpleHTTPRequestHandler

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), args[1] if len(args) > 1 else ""))

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8642
print("serving on http://localhost:%d" % port, flush=True)
HTTPServer(("127.0.0.1", port), Handler).serve_forever()
