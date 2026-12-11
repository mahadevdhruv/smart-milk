package main

import (
	"log"
	"net/http"
	"os"

	"smartmilk/api/internal/server"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	srv := server.New(server.Config{
		DatabaseURL: os.Getenv("DATABASE_URL"),
		DevMode:     os.Getenv("DEV_MODE") == "1",
	})
	addr := ":" + port
	log.Printf("smartmilk api listening on %s", addr)
	if err := http.ListenAndServe(addr, srv.Routes()); err != nil {
		log.Fatal(err)
	}
}
