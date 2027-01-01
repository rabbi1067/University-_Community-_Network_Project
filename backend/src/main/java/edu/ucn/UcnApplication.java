package edu.ucn;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Entry point for the UCN (University Community Network) backend.
 * Modular monolith architecture: each business feature has its own package
 * matching the frontend dashboard sidebar module 1-to-1.
 */
@SpringBootApplication
@EnableScheduling
public class UcnApplication {

    public static void main(String[] args) {
        SpringApplication.run(UcnApplication.class, args);
    }
}
