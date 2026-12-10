package com.angelys.sistema;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class SistemaAngelysApplication {
    public static void main(String[] args) {
        SpringApplication.run(SistemaAngelysApplication.class, args);
    }
}
